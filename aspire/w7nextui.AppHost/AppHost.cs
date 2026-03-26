using System.Net.Sockets;

var wpPort = int.Parse(Environment.GetEnvironmentVariable("WORDPRESS_PORT") ?? "8080");
var phpMyAdminPort = int.Parse(Environment.GetEnvironmentVariable("PHPMYADMIN_PORT") ?? "8081");
var mysqlPort = int.Parse(Environment.GetEnvironmentVariable("MYSQL_PORT") ?? "3306");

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

// WordPress container
var wordpress = builder.AddContainer("wordpress", "wordpress:beta-7.0-apache")
    .WithEnvironment("WORDPRESS_DB_NAME", "wordpress")
    // Use the MySQL root credentials from the MySQL resource (default created by AddMySql).  
    // If you prefer a non-root database user, configure it explicitly in MySQL and match here.
    .WithEnvironment("WORDPRESS_DB_USER", "root")
    .WithEnvironment("WORDPRESS_DB_PASSWORD", mysqlpass)
    .WithEnvironment("WORDPRESS_DB_HOST", "mysql:" + mysqlPort.ToString())
    .WithVolume("wordpress_data", "/var/www/html/wp-content", isReadOnly: false)
    .WithEndpoint(targetPort: 80, port: wpPort, scheme: "http", name: "wordpress-http", env: "WORDPRESS_URL", isExternal: true, isProxied: false, protocol: ProtocolType.Tcp)
    .WithReference(mysql)
    .WaitFor(mysql)
    .WithReference(wordpressDatabase)
    .WaitFor(wordpressDatabase)
    ;

Console.WriteLine("Aspire stack configured.");
Console.WriteLine("Starting AppHost...");

builder.Build().Run();