using EcommerceStore.Data;
using EcommerceStore.Models;
using EcommerceStore.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;

namespace EcommerceStore.Controllers
{
    [Route("Food")]
    public class FoodController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly IEmailService _emailService;

        public FoodController(ApplicationDbContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        [HttpGet("")]
        public IActionResult Index()
        {
            return View();
        }

        [HttpGet("{date:regex(^\\d{{1,2}}-[[A-Za-z]]{{3}}-\\d{{4}}$)}")]
        public IActionResult ByDate(string date)
        {
            if (!TryParseUrlDate(date, out var parsedDate))
            {
                return RedirectToAction(nameof(Index));
            }

            ViewBag.SelectedDate = parsedDate.ToString("yyyy-MM-dd");
            return View("Index");
        }

        [HttpGet("{*invalidPath}")]
        public IActionResult Fallback()
        {
            return RedirectToAction(nameof(Index));
        }

        private static bool TryParseUrlDate(string input, out DateTime parsedDate)
        {
            string[] formats = { "dd-MMM-yyyy", "d-MMM-yyyy", "yyyy-MM-dd" };
            return DateTime.TryParseExact(
                input,
                formats,
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None,
                out parsedDate);
        }

        [HttpGet("Index")]
        public IActionResult IndexRedirect()
        {
            return RedirectToAction(nameof(Index));
        }

        [HttpGet("CalendarOrders")]
        public async Task<IActionResult> CalendarOrders(string start, string end)
        {
            if (!DateTime.TryParseExact(start, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
                    System.Globalization.DateTimeStyles.None, out var startDate) ||
                !DateTime.TryParseExact(end, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
                    System.Globalization.DateTimeStyles.None, out var endDate))
            {
                return BadRequest("Invalid start or end date.");
            }

            var startUtc = DateTime.SpecifyKind(startDate.Date, DateTimeKind.Utc);
            var endUtc = DateTime.SpecifyKind(endDate.Date, DateTimeKind.Utc);

            var orders = await _context.AdminFoodOrders
                .AsNoTracking()
                .Where(o => o.DeliveryDate >= startUtc && o.DeliveryDate < endUtc)
                .OrderBy(o => o.DeliveryDate)
                .Select(o => new
                {
                    o.Id,
                    o.DeliveryDate,
                    o.Price,
                    o.IsCancelled
                })
                .ToListAsync();

            var events = orders.Select(o => new
            {
                id = o.Id.ToString(),
                title = "Food Menu",
                start = o.DeliveryDate.ToString("yyyy-MM-dd"),
                allDay = true,
                extendedProps = new
                {
                    orderId = o.Id,
                    price = o.Price,
                    isCancelled = o.IsCancelled
                }
            });

            return Json(events);
        }

        [HttpGet("OrderDetails/{id:int}")]
        public async Task<IActionResult> OrderDetails(int id)
        {
            var order = await _context.AdminFoodOrders
                .AsNoTracking()
                .Include(o => o.Items)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null)
            {
                return NotFound();
            }

            return await BuildOrderDetailsPartial(order);
        }

        [HttpGet("OrderDetailsByDate/{date}")]
        public async Task<IActionResult> OrderDetailsByDate(string date)
        {
            if (!TryParseUrlDate(date, out var parsedDate))
            {
                return BadRequest("Invalid date.");
            }

            var dayStartUtc = DateTime.SpecifyKind(parsedDate.Date, DateTimeKind.Utc);
            var dayEndUtc = dayStartUtc.AddDays(1);

            var order = await _context.AdminFoodOrders
                .AsNoTracking()
                .Include(o => o.Items)
                .Where(o => o.DeliveryDate >= dayStartUtc && o.DeliveryDate < dayEndUtc)
                .OrderByDescending(o => o.Id)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                return NotFound();
            }

            return await BuildOrderDetailsPartial(order);
        }

        private async Task<IActionResult> BuildOrderDetailsPartial(AdminFoodOrder order)
        {
            if (order.MaxOrders.HasValue)
            {
                var totalOrdered = await _context.CustomerFoodOrders
                    .AsNoTracking()
                    .CountAsync(o => o.AdminFoodOrderId == order.Id);
                ViewBag.RemainingOrders = Math.Max(0, order.MaxOrders.Value - totalOrdered);
            }

            if (order.DeliveryLocationIds != null && order.DeliveryLocationIds.Any())
            {
                ViewBag.UptownLocations = await _context.DeliveryLocations
                    .AsNoTracking()
                    .Where(l => order.DeliveryLocationIds.Contains(l.Id))
                    .ToListAsync();
            }
            else
            {
                ViewBag.UptownLocations = new List<DeliveryLocation>();
            }

            return PartialView("_FoodOrderDetails", order);
        }

        [HttpPost("Checkout")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Checkout(FoodCheckoutViewModel model)
        {
            if (ModelState.IsValid)
            {
                var adminOrder = await _context.AdminFoodOrders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == model.AdminFoodOrderId);
                if (adminOrder == null || adminOrder.IsCancelled || adminOrder.IsCompleted) 
                {
                    TempData["Error"] = "This food order is no longer available.";
                    return RedirectToAction(nameof(Index));
                }

                TimeZoneInfo charlotteTz;
                try { charlotteTz = TimeZoneInfo.FindSystemTimeZoneById("America/New_York"); }
                catch { try { charlotteTz = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time"); } catch { charlotteTz = TimeZoneInfo.Local; } }
                var todayCharlotte = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, charlotteTz).Date;
                if (adminOrder.DeliveryDate.Date < todayCharlotte)
                {
                    TempData["Error"] = "Ordering is closed because the delivery date has already passed.";
                    return RedirectToAction(nameof(Index));
                }

                var windowHours = adminOrder.OrderingWindowHours > 0 ? adminOrder.OrderingWindowHours : 24;
                var opensAtUtc = adminOrder.OrderingOpensAt
                    ?? DateTime.SpecifyKind(adminOrder.DeliveryDate.Date, DateTimeKind.Local).AddHours(-windowHours).ToUniversalTime();
                if (DateTime.UtcNow < opensAtUtc)
                {
                    var opensAtCharlotte = TimeZoneInfo.ConvertTimeFromUtc(opensAtUtc, charlotteTz);
                    TempData["Error"] = $"Ordering for this menu opens on {opensAtCharlotte:MMMM dd, yyyy 'at' h:mm tt}.";
                    return RedirectToAction(nameof(Index));
                }

                if (adminOrder.MaxOrders.HasValue)
                {
                    var totalOrdered = await _context.CustomerFoodOrders
                        .Where(o => o.AdminFoodOrderId == adminOrder.Id)
                        .CountAsync();
                        
                    if (totalOrdered >= adminOrder.MaxOrders.Value)
                    {
                        TempData["Error"] = $"Sorry, this menu is sold out. No more orders can be placed.";
                        return RedirectToAction(nameof(Index));
                    }
                }

                var customerOrder = new CustomerFoodOrder
                {
                    AdminFoodOrderId = adminOrder.Id,
                    CustomerEmail = model.CustomerEmail,
                    PhoneNumber = model.PhoneNumber,
                    DeliveryAddress = model.DeliveryAddress,
                    OrderDate = DateTime.UtcNow,
                    Status = OrderStatus.Pending,
                    MainQuantity = model.MainQuantity,
                    BasePrice = adminOrder.Price,
                    DeliveryCharge = adminOrder.DeliveryCharge
                };

                decimal foodSubtotal = adminOrder.Price * model.MainQuantity;

                if (model.AlaCarteQuantities != null)
                {
                    foreach (var (itemId, qty) in model.AlaCarteQuantities)
                    {
                        if (qty > 0)
                        {
                            var alaCarteItem = adminOrder.Items.FirstOrDefault(i => i.Id == itemId);
                            if (alaCarteItem != null && alaCarteItem.Price.HasValue)
                            {
                                customerOrder.AlaCarteItems.Add(new CustomerFoodOrderItem
                                {
                                    AdminFoodOrderItemId = alaCarteItem.Id,
                                    Name = alaCarteItem.Name,
                                    Price = alaCarteItem.Price.Value,
                                    Quantity = qty
                                });
                                foodSubtotal += (alaCarteItem.Price.Value * qty);
                            }
                        }
                    }
                }

                decimal salesTax = 0;
                if (adminOrder.AddTaxToCustomers && adminOrder.TaxPercentage > 0)
                {
                    salesTax = Math.Round((foodSubtotal * adminOrder.TaxPercentage) / 100m, 2);
                }

                decimal total = foodSubtotal + adminOrder.DeliveryCharge + salesTax;
                customerOrder.TotalAmount = total;
                customerOrder.AdminFoodOrder = adminOrder;
                _context.CustomerFoodOrders.Add(customerOrder);
                await _context.SaveChangesAsync();
                
                // Send Email Notification
                try
                {
                    await _emailService.SendFoodOrderConfirmationEmailAsync(customerOrder);
                    System.Diagnostics.Debug.WriteLine($"Food Order Email sent to {customerOrder.CustomerEmail} with Order ID: {customerOrder.UniqueOrderId}");
                }
                catch (Exception ex)
                {
                    System.Diagnostics.Debug.WriteLine($"Failed to send food order email: {ex.Message}");
                    // We don't want to fail the checkout if email sending fails
                }

                TempData["Message"] = "Food Order placed successfully!";
                return RedirectToAction(nameof(Confirmation), new { id = customerOrder.UniqueOrderId });
            }
            TempData["Error"] = "Please fill in all required fields.";
            return RedirectToAction(nameof(Index));
        }

        [HttpGet("Confirmation/{id}")]
        public async Task<IActionResult> Confirmation(string id)
        {
            var customerOrder = await _context.CustomerFoodOrders
                .Include(o => o.AdminFoodOrder)
                .Include(o => o.AlaCarteItems)
                .FirstOrDefaultAsync(o => o.UniqueOrderId == id);

            if (customerOrder == null)
            {
                return NotFound();
            }

            // If this is an Uptown pickup order, look up the matched pickup location coordinates
            if (customerOrder.DeliveryAddress.StartsWith("Uptown Pickup:", StringComparison.OrdinalIgnoreCase))
            {
                var locName = customerOrder.DeliveryAddress.Substring("Uptown Pickup:".Length).Trim();
                var pickupLocation = await _context.DeliveryLocations
                    .FirstOrDefaultAsync(l => l.Name.ToLower() == locName.ToLower() || locName.ToLower().StartsWith(l.Name.ToLower()));

                ViewBag.PickupLocation = pickupLocation;
            }

            return View(customerOrder);
        }

        [HttpGet("Reviews")]
        public async Task<IActionResult> GetReviews([FromQuery] int? adminFoodOrderId = null)
        {
            var query = _context.FoodReviews
                .AsNoTracking()
                .Include(r => r.AdminFoodOrder)
                .Where(r => r.IsVisible);

            var allReviews = await query
                .OrderByDescending(r => r.CreatedAt)
                .Take(100)
                .Select(r => new
                {
                    r.Id,
                    r.AdminFoodOrderId,
                    DeliveryDate = r.AdminFoodOrder != null ? r.AdminFoodOrder.DeliveryDate : (DateTime?)null,
                    r.CustomerEmail,
                    r.Rating,
                    r.ReviewText,
                    r.CreatedAt
                })
                .ToListAsync();

            var count = allReviews.Count;
            var averageRating = count > 0 ? Math.Round(allReviews.Average(r => r.Rating), 1) : 0.0;

            var items = allReviews.Select(r => new
            {
                id = r.Id,
                adminFoodOrderId = r.AdminFoodOrderId,
                menuDate = r.DeliveryDate.HasValue ? r.DeliveryDate.Value.ToString("MMM dd, yyyy") : null,
                maskedEmail = MaskEmail(r.CustomerEmail),
                rating = r.Rating,
                reviewText = r.ReviewText,
                createdAt = r.CreatedAt.ToString("MMM dd, yyyy")
            });

            return Json(new
            {
                count,
                averageRating,
                reviews = items
            });
        }

        [HttpPost("Reviews")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> PostReview([FromBody] CreateFoodReviewRequest request)
        {
            if (request == null)
            {
                return BadRequest(new { error = "Invalid review submission." });
            }

            request.CustomerEmail = (request.CustomerEmail ?? string.Empty).Trim();
            request.ReviewText = (request.ReviewText ?? string.Empty).Trim();

            if (!ModelState.IsValid)
            {
                var firstError = ModelState.Values
                    .SelectMany(v => v.Errors)
                    .Select(e => e.ErrorMessage)
                    .FirstOrDefault() ?? "Please check your review details.";
                return BadRequest(new { error = firstError });
            }

            if (ContainsUnsafeMarkup(request.ReviewText))
            {
                return BadRequest(new { error = "HTML tags, scripts, or code snippets are not allowed in reviews." });
            }

            int? validOrderId = null;
            if (request.AdminFoodOrderId.HasValue)
            {
                var exists = await _context.AdminFoodOrders
                    .AsNoTracking()
                    .AnyAsync(o => o.Id == request.AdminFoodOrderId.Value);
                if (exists) validOrderId = request.AdminFoodOrderId.Value;
            }

            var review = new FoodReview
            {
                AdminFoodOrderId = validOrderId,
                CustomerEmail = request.CustomerEmail,
                Rating = Math.Clamp(request.Rating, 1, 5),
                ReviewText = request.ReviewText,
                CreatedAt = DateTime.UtcNow,
                IsVisible = true
            };

            _context.FoodReviews.Add(review);
            await _context.SaveChangesAsync();

            return Json(new
            {
                success = true,
                review = new
                {
                    id = review.Id,
                    maskedEmail = MaskEmail(review.CustomerEmail),
                    rating = review.Rating,
                    reviewText = review.ReviewText,
                    createdAt = review.CreatedAt.ToString("MMM dd, yyyy")
                }
            });
        }

        private static string MaskEmail(string email)
        {
            if (string.IsNullOrWhiteSpace(email)) return "***";
            var atIndex = email.IndexOf('@');
            if (atIndex <= 0) return "***";

            var localPart = email.Substring(0, atIndex);
            var domain = email.Substring(atIndex); // includes '@'
            var visibleCount = Math.Min(2, localPart.Length);
            var prefix = localPart.Substring(0, visibleCount);
            return $"{prefix}*****{domain}";
        }

        private static bool ContainsUnsafeMarkup(string input)
        {
            if (string.IsNullOrEmpty(input)) return false;
            if (input.Contains('<') || input.Contains('>')) return true;
            if (System.Text.RegularExpressions.Regex.IsMatch(
                input,
                @"(javascript\s*:|vbscript\s*:|data\s*:\s*text/html|on\w+\s*=)",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase))
            {
                return true;
            }
            return false;
        }
    }
}
