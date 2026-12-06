using System.ComponentModel.DataAnnotations;

namespace EcommerceStore.Models
{
    public class TrackingBannerMessage
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(500)]
        public string Message { get; set; } = string.Empty;

        public bool IsActive { get; set; } = true;
    }
}
