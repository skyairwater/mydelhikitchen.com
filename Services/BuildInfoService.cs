using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;

namespace EcommerceStore.Services;

/// <summary>
/// Singleton service that inspects compiled .NET assembly attributes and metadata
/// at runtime to expose release version, GitHub Actions build number, and Git commit SHA.
/// If no CI/CD metadata is present (e.g. during local developer builds), it displays "Development Build".
/// </summary>
public class BuildInfoService : IBuildInfoService
{
    /// <inheritdoc />
    public string ReleaseVersion { get; }

    /// <inheritdoc />
    public string BuildNumber { get; }

    /// <inheritdoc />
    public string CommitHash { get; }

    /// <inheritdoc />
    public string ShortCommitHash { get; }

    /// <inheritdoc />
    public bool IsDevelopmentBuild { get; }

    /// <inheritdoc />
    public string DisplayText { get; }

    /// <summary>
    /// Initializes a new instance of <see cref="BuildInfoService"/> by reflecting upon the assembly metadata.
    /// </summary>
    public BuildInfoService()
    {
        // Target this service's containing assembly where compiled AssemblyMetadata attributes reside
        var assembly = typeof(BuildInfoService).Assembly;

        // Extract all AssemblyMetadataAttribute entries into a case-insensitive dictionary
        var metadata = assembly.GetCustomAttributes<AssemblyMetadataAttribute>()
            .GroupBy(a => a.Key, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.Last().Value ?? string.Empty, StringComparer.OrdinalIgnoreCase);

        // 1. Retrieve Release Version from AssemblyMetadata
        string? releaseVersion = null;
        if (metadata.TryGetValue("ReleaseVersion", out var relVer) && !string.IsNullOrWhiteSpace(relVer))
        {
            releaseVersion = relVer.Trim();
        }
        else if (metadata.TryGetValue("Version", out var ver) && !string.IsNullOrWhiteSpace(ver) && ver != "1.0.0")
        {
            releaseVersion = ver.Trim();
        }

        // 2. Retrieve Build Number (e.g. from GITHUB_RUN_NUMBER or BuildNumber)
        string? buildNumber = null;
        if (metadata.TryGetValue("BuildNumber", out var bldNum) && !string.IsNullOrWhiteSpace(bldNum))
        {
            buildNumber = bldNum.Trim();
        }
        else if (metadata.TryGetValue("GITHUB_RUN_NUMBER", out var ghRunNum) && !string.IsNullOrWhiteSpace(ghRunNum))
        {
            buildNumber = ghRunNum.Trim();
        }

        // 3. Retrieve Git Commit Hash (e.g. from GITHUB_SHA or CommitHash)
        string? commitHash = null;
        if (metadata.TryGetValue("CommitHash", out var cHash) && !string.IsNullOrWhiteSpace(cHash))
        {
            commitHash = cHash.Trim();
        }
        else if (metadata.TryGetValue("GITHUB_SHA", out var ghSha) && !string.IsNullOrWhiteSpace(ghSha))
        {
            commitHash = ghSha.Trim();
        }
        else if (metadata.TryGetValue("CommitSha", out var cSha) && !string.IsNullOrWhiteSpace(cSha))
        {
            commitHash = cSha.Trim();
        }

        // Determine if running locally without CI/CD metadata
        // A build is considered a local development build when no release/build metadata was passed during compilation
        bool isDev = string.IsNullOrWhiteSpace(releaseVersion) && string.IsNullOrWhiteSpace(buildNumber) && string.IsNullOrWhiteSpace(commitHash);

        if (!isDev && (string.Equals(buildNumber, "Local", StringComparison.OrdinalIgnoreCase) ||
                       string.Equals(releaseVersion, "Development", StringComparison.OrdinalIgnoreCase)))
        {
            isDev = true;
        }

        IsDevelopmentBuild = isDev;
        ReleaseVersion = releaseVersion ?? string.Empty;
        BuildNumber = buildNumber ?? string.Empty;
        CommitHash = commitHash ?? string.Empty;

        // Produce a short commit SHA (typically 7 characters)
        if (!string.IsNullOrWhiteSpace(CommitHash))
        {
            ShortCommitHash = CommitHash.Length > 7 ? CommitHash.Substring(0, 7) : CommitHash;
        }
        else
        {
            ShortCommitHash = string.Empty;
        }

        // Construct footer display text
        if (isDev)
        {
            DisplayText = "Development Build";
        }
        else
        {
            // Example format: Release v1.0.4 | Build #25 | Commit: a7f3c92
            var parts = new List<string>();

            // Release version segment
            if (!string.IsNullOrWhiteSpace(ReleaseVersion))
            {
                var formattedVer = ReleaseVersion.StartsWith("v", StringComparison.OrdinalIgnoreCase)
                    ? ReleaseVersion
                    : $"v{ReleaseVersion}";
                parts.Add($"Release {formattedVer}");
            }
            else
            {
                parts.Add("Release");
            }

            // Build number segment
            if (!string.IsNullOrWhiteSpace(BuildNumber))
            {
                var formattedBuild = BuildNumber.StartsWith("#") ? BuildNumber : $"#{BuildNumber}";
                parts.Add($"Build {formattedBuild}");
            }

            // Commit SHA segment
            if (!string.IsNullOrWhiteSpace(ShortCommitHash))
            {
                parts.Add($"Commit: {ShortCommitHash}");
            }

            DisplayText = parts.Count > 0 ? string.Join(" | ", parts) : "Development Build";
        }
    }
}
