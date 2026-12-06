using EcommerceStore.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceStore.Controllers
{
    public class DeliveryTrackingController : Controller
    {
        private readonly ApplicationDbContext _context;

        public DeliveryTrackingController(ApplicationDbContext context)
        {
            _context = context;
        }

        [Route("tracking")]
        [Route("tracking/live")]
        [Route("delivery-tracking")]
        [Route("delivery-tracking/live")]
        [Route("driver-live")]
        public async Task<IActionResult> Live([FromQuery] string? type)
        {
            ViewData["DeliveryType"] = string.IsNullOrWhiteSpace(type) ? "All" : type;
            ViewData["TrackingMessage"] = await GetRandomBannerMessageAsync();
            return View("~/Views/DeliveryTracking/Live.cshtml");
        }

        [Route("tracking/food")]
        [Route("delivery-tracking/food")]
        [Route("food-delivery/tracking")]
        public async Task<IActionResult> FoodLive()
        {
            ViewData["DeliveryType"] = "Food";
            ViewData["TrackingMessage"] = await GetRandomBannerMessageAsync();
            return View("~/Views/DeliveryTracking/Live.cshtml");
        }

        [Route("tracking/grocery")]
        [Route("tracking/groceries")]
        [Route("delivery-tracking/groceries")]
        [Route("grocery-delivery/tracking")]
        public async Task<IActionResult> GroceryLive()
        {
            ViewData["DeliveryType"] = "Grocery";
            ViewData["TrackingMessage"] = await GetRandomBannerMessageAsync();
            return View("~/Views/DeliveryTracking/Live.cshtml");
        }

        [HttpGet("/api/random-message")]
        public async Task<IActionResult> GetRandomMessage([FromQuery] string? exclude = null)
        {
            var message = await GetRandomBannerMessageAsync(exclude);
            return Json(new { message });
        }

        private async Task<string?> GetRandomBannerMessageAsync(string? exclude = null)
        {
            var query = _context.TrackingBannerMessages
                .AsNoTracking()
                .Where(m => m.IsActive);

            if (!string.IsNullOrWhiteSpace(exclude))
            {
                var filteredCount = await query.CountAsync(m => m.Message != exclude);
                if (filteredCount > 0)
                {
                    var filteredSkip = Random.Shared.Next(filteredCount);
                    return await query
                        .Where(m => m.Message != exclude)
                        .OrderBy(m => m.Id)
                        .Skip(filteredSkip)
                        .Select(m => m.Message)
                        .FirstOrDefaultAsync();
                }
            }

            var count = await query.CountAsync();
            if (count == 0) return null;

            var skip = Random.Shared.Next(count);
            return await query
                .OrderBy(m => m.Id)
                .Skip(skip)
                .Select(m => m.Message)
                .FirstOrDefaultAsync();
        }
    }
}
