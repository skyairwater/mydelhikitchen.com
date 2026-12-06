using Microsoft.AspNetCore.Identity;
using EcommerceStore.Data;
using EcommerceStore.Models;
using Microsoft.EntityFrameworkCore;

namespace EcommerceStore.Data;

public static class DbSeeder
{

    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        await SeedAdminUserAsync(serviceProvider);
        await SeedMaintenanceModesAsync(serviceProvider);
        await SeedAppDynamicMessagesAsync(serviceProvider);
        await SeedDeliveryLocationsAsync(serviceProvider);
        await SeedTrackingBannerMessagesAsync(serviceProvider);
    }

    public static async Task SeedTrackingBannerMessagesAsync(IServiceProvider serviceProvider)
    {
        var db = serviceProvider.GetRequiredService<ApplicationDbContext>();
        var sentences = new[]
        {
            "Take care of your health. Leave the cooking to us.",
            "Your health is your greatest wealth. Everything else can wait.",
            "Let us take care of your dinner while you take care of yourself.",
            "Eat fresh, think positive and live happily.",
            "Your body deserves good nutrition, not just another cup of coffee.",
            "Vegetables are nature's little gifts to your well-being.",
            "Life is complicated enough. Dinner shouldn't be.",
            "Meet your deadlines, but don't skip your meals.",
            "Good food is a wonderful way to show yourself some love.",
            "Your body needs nourishment just as your mind needs peace.",
            "Less worrying, more smiling and plenty of vegetables.",
            "Your laptop can run on electricity, but you need proper nutrition.",
            "Enjoy the goodness of vegetarian food, one delicious bite at a time.",
            "Invest in your health before investing in your next gadget.",
            "Take care of your heart, your mind and your appetite.",
            "Whatever your worries are today, let dinner be one less.",
            "Eat mindfully, rest peacefully and live joyfully.",
            "Your health deserves a permanent place on your priority list.",
            "Let your plate be colorful and your evening peaceful.",
            "Don't sacrifice your health for another completed task.",
            "Your stomach deserves better than coffee and conference calls.",
            "Life is better with fresh vegetables and fewer worries.",
            "Work may be demanding, but nourishing yourself is always worthwhile.",
            "Vegetarian food can be delicious, nourishing and comforting.",
            "Your well-being matters more than your next performance review.",
            "Take a break from your busy world and enjoy a wholesome meal.",
            "You take care of your family. Remember to take care of yourself too.",
            "Let us handle the kitchen while you enjoy precious family time.",
            "May your plate be full of goodness and your heart full of happiness.",
            "Whatever challenges life brings, let us make your mealtime a little easier.",
            "Life is more than deadlines and deployment dates.",
            "Even the best developers need a lunch break.",
            "Your happiness deserves a higher priority than your backlog.",
            "Keep calm. Your food is on its way!",
            "You are a human being, not a background service.",
            "Take a break before your brain throws an exception.",
            "Not every problem needs a solution today.",
            "Your career is a marathon, not a sprint review.",
            "Good food is the best kind of production support.",
            "Your worth is not measured by your Jira tickets.",
            "Even servers need downtime. So do you.",
            "Today's bugs are tomorrow's funny stories.",
            "Don't let a bad meeting ruin a good evening.",
            "Your family needs your presence more than your company needs another email.",
            "Life has no undo button. Enjoy the little moments.",
            "May your food be hot and your production issues be cold.",
            "Some days, simply showing up is an achievement.",
            "Remember to recharge yourself, not just your laptop.",
            "Happiness doesn't require administrator privileges.",
            "Your dinner is loading. Please enjoy the wait.",
            "Be kind to yourself. You are still a work in progress.",
            "Your mental peace is a feature, not an optional enhancement.",
            "Behind every great developer is a well-fed stomach.",
            "May your weekends be free of production alerts.",
            "Don't debug your entire life in one evening.",
            "Small progress is still progress.",
            "You deserve appreciation even when nobody sends a thank-you email.",
            "Your food has a delivery schedule. Your happiness doesn't need one.",
            "Not everything in life needs to be optimized.",
            "Close your laptop and open your heart to life's little joys.",
            "Every difficult day eventually becomes yesterday.",
            "Life is too short for unnecessary meetings and cold food.",
            "Your best investment is your well-being.",
            "Take life one day at a time and dinner one bite at a time.",
            "Don't forget to schedule some happiness on your calendar.",
            "Even superheroes need dinner.",
            "May your worries decrease and your happiness scale automatically.",
            "You are doing better than you sometimes give yourself credit for.",
            "Your stomach has raised a high-priority ticket. We are working on it!",
            "Success means little if you forget to enjoy the journey.",
            "Be patient with yourself. Great things take time.",
            "Your life deserves better than an endless loading screen.",
            "Work hard, rest well and eat happily.",
            "Some problems can wait until after dinner.",
            "May your food arrive faster than your company's approval process.",
            "Your peace of mind is worth protecting.",
            "A bad day at work doesn't make you bad at life.",
            "Don't carry today's office stress into tomorrow's happiness.",
            "Even a small smile can brighten an ordinary day.",
            "Your food is coming. Your stress is welcome to leave.",
            "Life isn't a competition. Everyone has their own timeline.",
            "Remember that rest is productive too.",
            "May your happiness have unlimited storage.",
            "Your family time deserves zero interruptions.",
            "Sometimes the best solution is a good meal and a good night's sleep.",
            "You don't have to be perfect to be wonderful.",
            "Your dreams are bigger than your daily stand-up meeting.",
            "Don't let temporary setbacks define your permanent potential.",
            "Good food and good company are timeless technologies.",
            "May your life have fewer exceptions and more celebrations.",
            "Take a moment to appreciate how far you've come.",
            "Your job is part of your life, not your entire identity.",
            "Let your worries log out for the evening.",
            "Every day offers a new opportunity to begin again.",
            "Your happiness doesn't need management approval.",
            "Be proud of the challenges you've already overcome.",
            "May your coffee be strong, your code be clean and your dinner be delicious.",
            "Sometimes doing nothing is exactly what you need.",
            "You deserve a peaceful evening regardless of today's productivity.",
            "Don't postpone happiness until your next promotion.",
            "Life's best moments rarely happen in conference calls.",
            "May your home be filled with laughter and delicious aromas.",
            "Your food is being prepared with care. Treat yourself with the same care.",
            "Whatever today brought you, tomorrow offers another chance.",
            "Thank you for working hard. Now it's time to enjoy something delicious.",
            "Charlotte was officially incorporated in 1768.",
            "Charlotte is named after Queen Charlotte of England.",
            "Charlotte is affectionately known as the Queen City.",
            "Uptown received its official name in 1974.",
            "Uptown sits along a natural elevated ridge.",
            "America's first documented gold discovery occurred near Charlotte in 1799.",
            "A 12-year-old boy discovered that famous gold nugget.",
            "The 17-pound gold nugget was once used as a doorstop.",
            "Charlotte opened a branch of the US Mint in 1837.",
            "Abandoned gold mines still exist beneath Uptown Charlotte.",
            "Charlotte is one of America's largest banking centers.",
            "Bank of America is headquartered in Charlotte.",
            "Charlotte's first bank opened in 1834.",
            "Uptown Charlotte is divided into four historic wards.",
            "Trade and Tryon streets follow ancient trading routes.",
            "George Washington visited Charlotte in 1791.",
            "Four bronze statues decorate the Trade and Tryon intersection.",
            "Charlotte's crown symbol honors Queen Charlotte.",
            "Charlotte's hornet nickname dates back to the Revolutionary War.",
            "Charlotte's historic Fourth Ward features Victorian-style houses.",
            "Charlotte introduced electric streetcars in 1891.",
            "Charlotte hosted NASCAR's first Strictly Stock race in 1949.",
            "The first Family Dollar store opened in Charlotte in 1959.",
            "Charlotte was once a major cotton and textile center.",
            "Charlotte's railroad connections helped transform its economy.",
            "North Carolina's first art museum opened in Charlotte in 1936.",
            "Uptown's Second Ward was historically known as Brooklyn.",
            "Mecklenburg County was named after Queen Charlotte's German homeland.",
            "Charlotte's early street layout followed natural geography.",
            "Charlotte's banking skyline grew from a historic trading town.",
            "My wallet is like an onion. Opening it makes me cry.",
            "I finally got eight hours of sleep. It took me three days.",
            "Common sense is like deodorant. Those who need it most rarely use it.",
            "My favorite exercise is a cross between a lunge and a crunch. I call it lunch.",
            "I put my phone on airplane mode, but it still hasn't taken off.",
            "Marriage is finding that special someone you can annoy forever.",
            "My bed and I are perfect for each other, but my alarm keeps separating us.",
            "I don't need a personal trainer. I need someone to follow me around and say no to snacks.",
            "Some people graduate with honors. I am just honored to have graduated.",
            "Behind every successful IT professional is a collection of forgotten passwords.",
            "I told my computer I needed a break. Now it keeps showing me vacation ads.",
            "Calories don't count when you're eating with friends. At least that's my theory.",
            "My cooking has two settings: undercooked and smoke detector.",
            "I love deadlines, especially the sound they make as they fly past.",
            "Weekends should come with a pause button.",
            "I have a balanced diet. A snack in each hand.",
            "My brain has too many tabs open, and I can't find where the music is coming from.",
            "Nothing brings a family together like the Wi-Fi going down.",
            "I started with nothing, and I still have most of it.",
            "Exercise? I thought you said extra fries.",
            "My retirement plan is to remember where I left my money.",
            "Working from home means attending international meetings in local pajamas.",
            "The quickest way to find something is to buy a replacement.",
            "Life was simpler when Apple and Blackberry were just fruits.",
            "I don't snore. I dream that I'm a motorcycle.",
            "Adulting is mostly wondering what to cook for dinner every single day.",
            "My grocery list is organized. My life is still in beta.",
            "An empty stomach makes every food delivery feel like a software release.",
            "Money can't buy happiness, but it can buy samosas, which is pretty close.",
            "Life is short. Smile while you still have all your teeth.",
            "Let's circle back after dinner. Everything sounds better on a full stomach.",
            "Let's take this offline. Preferably somewhere with good food.",
            "Thinking outside the box is easier when the box contains samosas.",
            "Let's touch base. Apparently, saying hello is no longer professional.",
            "Quick sync: The corporate definition of losing 45 minutes.",
            "Let's deep dive into something that could have been an email.",
            "Moving forward, I would like fewer meetings and more snacks.",
            "Let's align our priorities. Dinner comes first.",
            "Low-hanging fruit is corporate language for someone else's easy work.",
            "Let's put a pin in it. My calendar is already a pincushion.",
            "Bandwidth is what I had before everyone started scheduling meetings.",
            "Let's leverage our synergies. Whatever that means.",
            "Work-life balance is not supposed to be a stretch goal.",
            "Let's revisit this tomorrow. Today has suffered enough.",
            "Per my last email is corporate language for please read.",
            "Let's socialize this idea before it becomes actual work.",
            "Action items are meeting souvenirs nobody wants.",
            "Let's boil the ocean. Apparently, boiling water isn't ambitious enough.",
            "Visibility is important, especially when looking for your delivery driver.",
            "Let's move the needle. Preferably toward the weekend.",
            "Please find attached my enthusiasm for Friday.",
            "Let's keep everyone in the loop until nobody knows what's happening.",
            "Resource optimization means doing three people's jobs with one laptop.",
            "An urgent request is often someone else's forgotten task.",
            "Let's streamline the process by adding another approval.",
            "Let's double-click on that. Apparently, one click isn't strategic enough.",
            "Your dinner is a deliverable with real business value.",
            "Let's create a roadmap from the office to the dining table.",
            "Out of office is my favorite corporate communication.",
            "Let's close the loop on hunger and open the box of happiness."
        };

        var existing = await db.TrackingBannerMessages
            .AsNoTracking()
            .Select(m => m.Message)
            .ToHashSetAsync();

        var toAdd = sentences
            .Where(s => !existing.Contains(s))
            .Select(s => new TrackingBannerMessage { Message = s, IsActive = true })
            .ToList();

        if (toAdd.Count > 0)
        {
            db.TrackingBannerMessages.AddRange(toAdd);
            await db.SaveChangesAsync();
        }
    }

    public static async Task SeedDeliveryLocationsAsync(IServiceProvider serviceProvider)
    {
        var db = serviceProvider.GetRequiredService<ApplicationDbContext>();
        if (!await db.DeliveryLocations.AnyAsync())
        {
            db.DeliveryLocations.AddRange(
                new DeliveryLocation
                {
                    Name = "Bank of America Corporate Center",
                    Description = "100 N Tryon St, Charlotte, NC 28202",
                    Latitude = 35.2273,
                    Longitude = -80.8431,
                    IsEnabled = true
                },
                new DeliveryLocation
                {
                    Name = "Duke Energy Plaza / 550 S Tryon",
                    Description = "525 S Tryon St, Charlotte, NC 28202",
                    Latitude = 35.2238,
                    Longitude = -80.8492,
                    IsEnabled = true
                },
                new DeliveryLocation
                {
                    Name = "The Green / Wells Fargo Plaza",
                    Description = "401 S Tryon St, Charlotte, NC 28202",
                    Latitude = 35.2246,
                    Longitude = -80.8475,
                    IsEnabled = true
                }
            );
            await db.SaveChangesAsync();
        }
    }

    public static async Task SeedAppDynamicMessagesAsync(IServiceProvider serviceProvider)
    {
        var db = serviceProvider.GetRequiredService<ApplicationDbContext>();
        
        var hasGroceriesMsg = await db.AppDynamicMessages.AnyAsync(m => m.Tag == "Groceries message");
        if (!hasGroceriesMsg)
        {
            db.AppDynamicMessages.Add(new AppDynamicMessage
            {
                Tag = "Groceries message",
                Content = "Free delivery for Delhi Kitchen Customers!",
                LastUpdated = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }
    }

    public static async Task SeedMaintenanceModesAsync(IServiceProvider serviceProvider)
    {
        var db = serviceProvider.GetRequiredService<ApplicationDbContext>();
        
        var pages = new[]
        {
            new { Controller = "Food", Action = (string?)null, Name = "Food (All Pages)" },
            new { Controller = "Home", Action = "Groceries", Name = "Groceries" },
            new { Controller = "Home", Action = "Catering", Name = "Catering" }
        };

        foreach (var page in pages)
        {
            if (!await db.MaintenanceModes.AnyAsync(m => m.ControllerName == page.Controller && m.ActionName == page.Action))
            {
                db.MaintenanceModes.Add(new MaintenanceMode 
                { 
                    ControllerName = page.Controller, 
                    ActionName = page.Action,
                    IsEnabled = true 
                });
            }
        }

        // Clean up old broad maintenance modes if they exist
        var allModes = await db.MaintenanceModes.ToListAsync();
        var oldModes = allModes
            .Where(m => !pages.Any(p => p.Controller == m.ControllerName && p.Action == m.ActionName))
            .ToList();
        
        if (oldModes.Any())
        {
            db.MaintenanceModes.RemoveRange(oldModes);
        }

        await db.SaveChangesAsync();
    }

    public static async Task SeedAdminUserAsync(IServiceProvider serviceProvider)
    {
        var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var configuration = serviceProvider.GetRequiredService<IConfiguration>();

        var adminEmail = configuration["AdminUser:Email"];
        var adminPassword = configuration["AdminUser:Password"];

        if (string.IsNullOrEmpty(adminEmail) || string.IsNullOrEmpty(adminPassword))
        {
            return; // Skip if configuration is not provided
        }

        var adminUser = await userManager.FindByEmailAsync(adminEmail);
        if (adminUser == null)
        {
            adminUser = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                EmailConfirmed = true,
                IsAdmin = true
            };

            var result = await userManager.CreateAsync(adminUser, adminPassword);
            if (!result.Succeeded)
            {
                throw new Exception($"Failed to create admin user: {string.Join(", ", result.Errors.Select(e => e.Description))}");
            }
        }
        else if (!adminUser.IsAdmin)
        {
            adminUser.IsAdmin = true;
            await userManager.UpdateAsync(adminUser);
        }
    }
}
