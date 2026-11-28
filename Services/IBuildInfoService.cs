namespace EcommerceStore.Services;

/// <summary>
/// Service contract for providing build and release version information
/// extracted from compiled .NET assembly metadata.
/// </summary>
public interface IBuildInfoService
{
    /// <summary>
    /// Gets the release version (e.g., "1.0.4" or "v1.0.4").
    /// </summary>
    string ReleaseVersion { get; }

    /// <summary>
    /// Gets the CI/CD build number (e.g., "25").
    /// </summary>
    string BuildNumber { get; }

    /// <summary>
    /// Gets the full Git commit SHA.
    /// </summary>
    string CommitHash { get; }

    /// <summary>
    /// Gets the shortened 7-character Git commit SHA (e.g., "a7f3c92").
    /// </summary>
    string ShortCommitHash { get; }

    /// <summary>
    /// Gets a value indicating whether the application is running as a local development build
    /// without CI/CD metadata.
    /// </summary>
    bool IsDevelopmentBuild { get; }

    /// <summary>
    /// Gets the formatted display text to show in the website footer.
    /// Example with CI/CD metadata: "Release v1.0.4 | Build #25 | Commit: a7f3c92"
    /// Example local development: "Development Build"
    /// </summary>
    string DisplayText { get; }
}
