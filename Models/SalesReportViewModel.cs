using System;
using System.Collections.Generic;

namespace EcommerceStore.Models
{
    public class SalesOrderRow
    {
        public string UniqueOrderId { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty; // "Food" or "Grocery"
        public DateTime OrderDateLocal { get; set; }
        public string DateKey => OrderDateLocal.ToString("yyyy-MM-dd");
        public string DateDisplay => OrderDateLocal.ToString("ddd, MMM dd, yyyy");
        public string MonthDisplay => OrderDateLocal.ToString("MMMM yyyy");
        public string CustomerEmail { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }
    }

    public class SalesReportViewModel
    {
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string Category { get; set; } = "All"; // "All", "Food", "Grocery"

        public decimal FoodSales { get; set; }
        public int FoodOrderCount { get; set; }

        public decimal GrocerySales { get; set; }
        public int GroceryOrderCount { get; set; }

        public decimal TotalSales => FoodSales + GrocerySales;
        public int TotalOrderCount => FoodOrderCount + GroceryOrderCount;

        public int CancelledOrderCount { get; set; }

        public List<SalesOrderRow> Orders { get; set; } = new();
    }
}
