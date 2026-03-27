using System.IO;
using System.Net.Sockets;
using System.Text.Json;

var wpPort = int.Parse(Environment.GetEnvironmentVariable("WORDPRESS_PORT") ?? "8081");
var phpMyAdminPort = int.Parse(Environment.GetEnvironmentVariable("PHPMYADMIN_PORT") ?? "8082");
var mysqlPort = int.Parse(Environment.GetEnvironmentVariable("MYSQL_PORT") ?? "3306");
var nextPort = int.Parse(Environment.GetEnvironmentVariable("NEXT_PORT") ?? "3000");

var builder = DistributedApplication.CreateBuilder(args);

// MySQL server
var mysqlpass = builder.AddParameter("mysql-password", "localrootpass");
var mysql = builder.AddMySql("mysql", password: mysqlpass, port: mysqlPort)
    .WithDataVolume("mysql_data", isReadOnly: false)
    // If you need an external endpoint for MySQL and DNS doesn't resolve, enable endpoint:
    // .WithEndpoint(targetPort: 3306, port: mysqlPort, scheme: "tcp", name: "mysql", env: "MYSQL_ENDPOINT", isExternal: true, isProxied: false, 
    //     protocol: ProtocolType.Tcp)
    .WithLifetime(ContainerLifetime.Persistent);

var wordpressDatabase = mysql.AddDatabase("wordpressdb", "wordpress");

// phpMyAdmin
mysql.WithPhpMyAdmin(phpMyAdmin =>
{
    phpMyAdmin.WithEnvironment("PMA_HOST", "mysql");
    // Use root credentials for the default Ashpire MySQL create path.
    phpMyAdmin.WithEnvironment("PMA_USER", "root");
    phpMyAdmin.WithEnvironment("PMA_PASSWORD", mysqlpass);
    phpMyAdmin.WithEndpoint(targetPort: 80, port: phpMyAdminPort, scheme: "http", name: "phpmyadmin-http", env: "PHPMYADMIN_URL", isExternal: true, isProxied: false, protocol: ProtocolType.Tcp);
}, "phpmyadmin");

// WordPress auto-install configuration from an external file
var configPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "scripts", "wordpress-config.json"));
if (!File.Exists(configPath))
{
    throw new FileNotFoundException("WordPress configuration not found", configPath);
}

var wordpressConfig = JsonSerializer.Deserialize<WordpressConfig>(File.ReadAllText(configPath))
    ?? throw new InvalidOperationException("Invalid WordPress config file");

var wordpressAdminUser = Environment.GetEnvironmentVariable("WORDPRESS_ADMIN_USER") ?? wordpressConfig.WordpressAdminUser;
var wordpressAdminPassword = Environment.GetEnvironmentVariable("WORDPRESS_ADMIN_PASSWORD") ?? wordpressConfig.WordpressAdminPassword;
var wordpressAdminEmail = Environment.GetEnvironmentVariable("WORDPRESS_ADMIN_EMAIL") ?? wordpressConfig.WordpressAdminEmail;
var wordpressSiteTitle = Environment.GetEnvironmentVariable("WORDPRESS_SITE_TITLE") ?? wordpressConfig.WordpressSiteTitle;
var wordpressUrl = Environment.GetEnvironmentVariable("WORDPRESS_URL") ?? wordpressConfig.WordpressUrl ?? $"http://localhost:{wpPort}";

// External script path; for local development, set this to the apphost scripts folder.
var scriptPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "scripts", "wordpress-init.sh"));
if (!File.Exists(scriptPath))
{
    throw new FileNotFoundException("WordPress startup script not found", scriptPath);
}

var wordpressInitScript = File.ReadAllText(scriptPath)
    .Replace("\r\n", "\n")
    .Replace("\r", "\n");

var acfJsonHostPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "acf-json"));
if (!Directory.Exists(acfJsonHostPath))
{
    Console.WriteLine("[w7nextui-apphost] WARNING: acf-json host directory not found: " + acfJsonHostPath);
}

// Docker bind mounts are handled by WithBindMount() in Aspire.
// Keep a windows path as is, since bind mount should accept absolute host directory paths.
var acfJsonHostBindPath = acfJsonHostPath;
if (OperatingSystem.IsWindows() && acfJsonHostPath.Length > 2 && acfJsonHostPath[1] == ':')
{
    // Convert to Docker-compatible path for Kubernetes or platforms that require /c style.
    var normalized = acfJsonHostPath.Replace('\\', '/');
    acfJsonHostBindPath = "/" + char.ToLowerInvariant(normalized[0]) + normalized.Substring(2);
    Console.WriteLine($"[w7nextui-apphost] Converted acf-json host path from '{acfJsonHostPath}' to '{acfJsonHostBindPath}' for Docker mount");
}

var repoRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
var uiHostPath = Path.Combine(repoRoot, "ui");
if (!Directory.Exists(uiHostPath))
{
    throw new DirectoryNotFoundException($"[w7nextui-apphost] ui folder not found at expected path: {uiHostPath}. Please place the Next.js app in the root /ui folder.");
}

var uiHostBindPath = uiHostPath;
if (OperatingSystem.IsWindows() && uiHostPath.Length > 2 && uiHostPath[1] == ':')
{
    var normalizedUi = uiHostPath.Replace('\\', '/');
    uiHostBindPath = "/" + char.ToLowerInvariant(normalizedUi[0]) + normalizedUi.Substring(2);
    Console.WriteLine($"[w7nextui-apphost] Converted ui host path from '{uiHostPath}' to '{uiHostBindPath}' for Docker mount");
}


var wordpress = builder.AddContainer("wordpress", "wordpress:beta-7.0-apache")
    .WithEnvironment("WORDPRESS_DB_NAME", "wordpress")
    .WithEnvironment("WORDPRESS_ADMIN_USER", wordpressAdminUser)
    .WithEnvironment("WORDPRESS_ADMIN_PASSWORD", wordpressAdminPassword)
    .WithEnvironment("WORDPRESS_ADMIN_EMAIL", wordpressAdminEmail)
    .WithEnvironment("WORDPRESS_SITE_TITLE", wordpressSiteTitle)
    .WithEnvironment("WORDPRESS_URL", wordpressUrl)
    .WithEnvironment("WORDPRESS_PLUGINS", "akismet jetpack advanced-custom-fields")
    .WithEnvironment("WORDPRESS_DB_USER", "root")
    .WithEnvironment("WORDPRESS_DB_PASSWORD", mysqlpass)
    .WithEnvironment("WORDPRESS_DB_HOST", "mysql:" + mysqlPort.ToString())
    .WithEnvironment("WORDPRESS_ADMIN_USER", wordpressAdminUser)
    .WithEnvironment("WORDPRESS_ADMIN_PASSWORD", wordpressAdminPassword)
    .WithEnvironment("WORDPRESS_ADMIN_EMAIL", wordpressAdminEmail)
    .WithEnvironment("WORDPRESS_SITE_TITLE", wordpressSiteTitle)
    .WithEnvironment("WORDPRESS_URL", wordpressUrl)
    .WithEnvironment("WORDPRESS_CONFIG_EXTRA", $"define('FS_METHOD', 'direct'); define('WP_HOME', '{wordpressUrl}'); define('WP_SITEURL', '{wordpressUrl}');")
    .WithVolume("wordpress_data", "/var/www/html/wp-content", isReadOnly: false)
    // Mount host acf-json into container path used by wordpress-init.sh
    .WithBindMount(acfJsonHostBindPath, "/var/www/acf-json", isReadOnly: true)
    .WithEnvironment("ACF_JSON_PATH", "/var/www/acf-json")
    .WithEndpoint(targetPort: 80, port: wpPort, scheme: "http", name: "wordpress-http", env: "WORDPRESS_ENDPOINT_URL", isExternal: true, isProxied: false, protocol: ProtocolType.Tcp)
    .WithEntrypoint("/bin/bash")
    .WithArgs(new[] { "-c", wordpressInitScript })
    .WithReference(mysql)
    .WaitFor(mysql)
    .WithReference(wordpressDatabase)
    .WaitFor(wordpressDatabase)
    ;


if (Directory.Exists(uiHostPath))
{
    builder.AddJavaScriptApp("nextjs", uiHostPath, runScriptName: "dev")
        .WithPnpm()
        .WithReference(mysql)
        .WaitFor(mysql)
        .WithReference(wordpressDatabase)
        .WaitFor(wordpressDatabase)
        .WithHttpEndpoint(
            env: "PORT",
            port: nextPort,
            isProxied: true
        )
        .WithEnvironment("NEXT_PUBLIC_WP_API", wordpressUrl);
}
else
{
    throw new DirectoryNotFoundException($"[w7nextui-apphost] ui folder not found at expected path: {uiHostPath}. Please place the Next.js app in the root /ui folder.");
}


Console.WriteLine("Aspire stack configured.");
Console.WriteLine("Starting AppHost...");

builder.Build().Run();

internal sealed record WordpressConfig
{
    public string WordpressAdminUser { get; init; } = "admin";
    public string WordpressAdminPassword { get; init; } = "localadminpass";
    public string WordpressAdminEmail { get; init; } = "admin@example.com";
    public string WordpressSiteTitle { get; init; } = "w7nextui";
    public string? WordpressUrl { get; init; }
}