using EcommerceStore.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EcommerceStore.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<Category> Categories { get; set; }
    public DbSet<Product> Products { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<OrderItem> OrderItems { get; set; }
    public DbSet<AdminFoodOrder> AdminFoodOrders { get; set; }
    public DbSet<AdminFoodOrderItem> AdminFoodOrderItems { get; set; }
    public DbSet<CustomerFoodOrder> CustomerFoodOrders { get; set; }
    public DbSet<CustomerFoodOrderItem> CustomerFoodOrderItems { get; set; }
    public DbSet<MaintenanceMode> MaintenanceModes { get; set; }
    public DbSet<AppDynamicMessage> AppDynamicMessages { get; set; }
    public DbSet<DeliveryLocation> DeliveryLocations { get; set; }
    public DbSet<TrackingBannerMessage> TrackingBannerMessages { get; set; }
    public DbSet<FoodReview> FoodReviews { get; set; }
}
