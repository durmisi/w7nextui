using System.IO;
using System.Net.Sockets;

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

// WordPress scripts folder – mounted read-only inside the container at /scripts.
// The init script reads wordpress-config.json at runtime; AppHost only supplies runtime-computed values as env vars.
var scriptsPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "scripts"));
if (!Directory.Exists(scriptsPath))
{
    throw new DirectoryNotFoundException("WordPress scripts folder not found: " + scriptsPath);
}

var scriptsBindPath = scriptsPath;
if (OperatingSystem.IsWindows() && scriptsPath.Length > 2 && scriptsPath[1] == ':')
{
    var normalizedScripts = scriptsPath.Replace('\\', '/');
    scriptsBindPath = "/" + char.ToLowerInvariant(normalizedScripts[0]) + normalizedScripts.Substring(2);
    Console.WriteLine($"[w7nextui-apphost] Converted scripts path from '{scriptsPath}' to '{scriptsBindPath}' for Docker mount");
}

// wordpressUrl is the only config value kept in AppHost; it wires the Next.js NEXT_PUBLIC_WP_API env var.
var wordpressUrl = Environment.GetEnvironmentVariable("WORDPRESS_URL") ?? $"http://localhost:{wpPort}";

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
    .WithEnvironment("WORDPRESS_DB_PASSWORD", mysqlpass)
    .WithEnvironment("WORDPRESS_DB_HOST", "mysql:" + mysqlPort.ToString())
    .WithBindMount(scriptsBindPath, "/scripts", isReadOnly: true)
    .WithVolume("wordpress_data", "/var/www/html/wp-content", isReadOnly: false)
    .WithEndpoint(targetPort: 80, port: wpPort, scheme: "http", name: "wordpress-http", env: "WORDPRESS_ENDPOINT_URL", isExternal: true, isProxied: false, protocol: ProtocolType.Tcp)
    .WithEntrypoint("/bin/bash")
    .WithArgs(new[] { "/scripts/wordpress-init.sh" })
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

