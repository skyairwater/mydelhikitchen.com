using System;
using System.ComponentModel.DataAnnotations;

namespace EcommerceStore.Models
{
    public class FoodReview
    {
        public int Id { get; set; }

        public int? AdminFoodOrderId { get; set; }
        public AdminFoodOrder? AdminFoodOrder { get; set; }

        [Required]
        [EmailAddress]
        [MaxLength(256)]
        public string CustomerEmail { get; set; } = string.Empty;

        [Range(1, 5)]
        public int Rating { get; set; }

        [Required]
        [MaxLength(1000)]
        public string ReviewText { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public bool IsVisible { get; set; } = true;
    }

    public class CreateFoodReviewRequest
    {
        public int? AdminFoodOrderId { get; set; }

        [Required(ErrorMessage = "Please enter your email address.")]
        [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
        [MaxLength(256)]
        public string CustomerEmail { get; set; } = string.Empty;

        [Range(1, 5, ErrorMessage = "Please select a star rating between 1 and 5.")]
        public int Rating { get; set; }

        [Required(ErrorMessage = "Please write your review.")]
        [MaxLength(1000, ErrorMessage = "Review cannot exceed 1000 characters.")]
        public string ReviewText { get; set; } = string.Empty;
    }
}
