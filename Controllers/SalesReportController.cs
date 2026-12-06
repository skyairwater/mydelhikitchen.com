using EcommerceStore.Data;
using EcommerceStore.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceStore.Controllers
{
    [Authorize(Policy = "AdminOnly")]
    public class SalesReportController : Controller
    {
        private readonly ApplicationDbContext _context;

        public SalesReportController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> Index(DateTime? startDate, DateTime? endDate, string? category = "All")
        {
            var tz = GetCharlotteTimeZone();
            var todayLocal = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz).Date;

            var startLocal = (startDate ?? new DateTime(todayLocal.Year, todayLocal.Month, 1)).Date;
            var endLocal = (endDate ?? todayLocal).Date;

            if (endLocal < startLocal)
            {
                (startLocal, endLocal) = (endLocal, startLocal);
            }

            var normalizedCategory = category?.Trim() switch
            {
                string c when c.Equals("Food", StringComparison.OrdinalIgnoreCase) => "Food",
                string c when c.Equals("Grocery", StringComparison.OrdinalIgnoreCase) => "Grocery",
                _ => "All"
            };

            bool includeFood = normalizedCategory != "Grocery";
            bool includeGrocery = normalizedCategory != "Food";

            var startUtc = TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(startLocal, DateTimeKind.Unspecified), tz);
            var endExclusiveUtc = TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(endLocal.AddDays(1), DateTimeKind.Unspecified), tz);

            var rows = new List<SalesOrderRow>();
            decimal foodSales = 0m;
            int foodCount = 0;
            decimal grocerySales = 0m;
            int groceryCount = 0;
            int cancelledCount = 0;

            if (includeFood)
            {
                var foodOrders = await _context.CustomerFoodOrders
                    .AsNoTracking()
                    .Where(o => o.OrderDate >= startUtc && o.OrderDate < endExclusiveUtc)
                    .Select(o => new
                    {
                        o.UniqueOrderId,
                        o.OrderDate,
                        o.CustomerEmail,
                        o.PhoneNumber,
                        o.Status,
                        o.TotalAmount
                    })
                    .ToListAsync();

                var activeFood = foodOrders.Where(o => o.Status != OrderStatus.Cancelled).ToList();
                cancelledCount += foodOrders.Count - activeFood.Count;
                foodSales = activeFood.Sum(o => o.TotalAmount);
                foodCount = activeFood.Count;

                foreach (var f in activeFood)
                {
                    rows.Add(new SalesOrderRow
                    {
                        UniqueOrderId = f.UniqueOrderId,
                        Category = "Food",
                        OrderDateLocal = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(f.OrderDate, DateTimeKind.Utc), tz),
                        CustomerEmail = f.CustomerEmail,
                        PhoneNumber = f.PhoneNumber,
                        Status = f.Status.ToString(),
                        TotalAmount = f.TotalAmount
                    });
                }
            }

            if (includeGrocery)
            {
                var groceryOrders = await _context.Orders
                    .AsNoTracking()
                    .Where(o => o.OrderDate >= startUtc && o.OrderDate < endExclusiveUtc)
                    .Select(o => new
                    {
                        o.UniqueOrderId,
                        o.OrderDate,
                        o.CustomerEmail,
                        o.PhoneNumber,
                        o.Status,
                        o.TotalAmount
                    })
                    .ToListAsync();

                var activeGrocery = groceryOrders.Where(o => o.Status != OrderStatus.Cancelled).ToList();
                cancelledCount += groceryOrders.Count - activeGrocery.Count;
                grocerySales = activeGrocery.Sum(o => o.TotalAmount);
                groceryCount = activeGrocery.Count;

                foreach (var g in activeGrocery)
                {
                    rows.Add(new SalesOrderRow
                    {
                        UniqueOrderId = g.UniqueOrderId,
                        Category = "Grocery",
                        OrderDateLocal = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(g.OrderDate, DateTimeKind.Utc), tz),
                        CustomerEmail = g.CustomerEmail,
                        PhoneNumber = g.PhoneNumber,
                        Status = g.Status.ToString(),
                        TotalAmount = g.TotalAmount
                    });
                }
            }

            var model = new SalesReportViewModel
            {
                StartDate = startLocal,
                EndDate = endLocal,
                Category = normalizedCategory,
                FoodSales = foodSales,
                FoodOrderCount = foodCount,
                GrocerySales = grocerySales,
                GroceryOrderCount = groceryCount,
                CancelledOrderCount = cancelledCount,
                Orders = rows.OrderByDescending(r => r.OrderDateLocal).ToList()
            };

            return View(model);
        }

        private static TimeZoneInfo GetCharlotteTimeZone()
        {
            try { return TimeZoneInfo.FindSystemTimeZoneById("America/New_York"); }
            catch
            {
                try { return TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time"); }
                catch { return TimeZoneInfo.Local; }
            }
        }
    }
}
