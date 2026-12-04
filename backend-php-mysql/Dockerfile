FROM php:8.3-apache

# Install production PHP configuration, compile pdo_mysql (and mbstring with libonig-dev if not precompiled), and verify required extensions
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && if ! php -r 'exit(extension_loaded("mbstring") ? 0 : 1);'; then \
        apt-get update \
        && apt-get install -y --no-install-recommends libonig-dev \
        && apt-mark manual libonig5 \
        && docker-php-ext-install -j"$(nproc)" pdo_mysql mbstring \
        && apt-get purge -y --auto-remove libonig-dev \
        && rm -rf /var/lib/apt/lists/*; \
    else \
        docker-php-ext-install -j"$(nproc)" pdo_mysql; \
    fi \
    && php -r "foreach (['pdo', 'pdo_mysql', 'mbstring', 'fileinfo', 'openssl', 'json'] as \$ext) { if (!extension_loaded(\$ext)) { fwrite(STDERR, \"Missing PHP extension: \$ext\n\"); exit(1); } }"

# Enable Apache modules required by backend .htaccess rules and routing
RUN a2enmod rewrite headers setenvif alias

# Match api/.user.ini upload & timeout limits and route container errors cleanly to stderr
RUN { \
        echo 'upload_max_filesize = 100M'; \
        echo 'post_max_size = 110M'; \
        echo 'max_execution_time = 300'; \
        echo 'max_input_time = 300'; \
        echo 'memory_limit = 256M'; \
        echo 'expose_php = Off'; \
        echo 'display_errors = Off'; \
        echo 'log_errors = On'; \
        echo 'error_log = /dev/stderr'; \
        echo 'date.timezone = UTC'; \
    } > "$PHP_INI_DIR/conf.d/99-sanstha.ini"

# Harden Apache defaults (loaded after security.conf), enforce upload protections outside the mountable
# /var/www/html/uploads volume, and configure DocumentRoot + /backend-php-mysql alias
RUN { \
        echo 'ServerName localhost'; \
        echo 'ServerTokens Prod'; \
        echo 'ServerSignature Off'; \
        echo 'Timeout 300'; \
    } > /etc/apache2/conf-available/z-sanstha-hardening.conf \
    && { \
        echo '<Directory "/var/www/html/uploads">'; \
        echo '    Options -Indexes'; \
        echo '    AllowOverride None'; \
        echo '    Require all granted'; \
        echo ''; \
        echo '    # Block hidden files (including .htaccess/.htpasswd/.env) inside writable uploads'; \
        echo '    <FilesMatch "^\.">'; \
        echo '        Require all denied'; \
        echo '    </FilesMatch>'; \
        echo ''; \
        echo '    # Disable execution or serving of scripts, HTML, and SVG/SVGZ in uploads'; \
        echo '    <FilesMatch "(?i)\.(php|phtml|php3|php4|php5|php7|php8|phps|pht|phar|inc|cgi|pl|py|sh|bash|html|htm|svg|svgz)$">'; \
        echo '        <IfModule mod_authz_core.c>'; \
        echo '            Require all denied'; \
        echo '        </IfModule>'; \
        echo '        <IfModule mod_mime.c>'; \
        echo '            SetHandler default-handler'; \
        echo '        </IfModule>'; \
        echo '    </FilesMatch>'; \
        echo ''; \
        echo '    <IfModule mod_php.c>'; \
        echo '        php_admin_flag engine off'; \
        echo '    </IfModule>'; \
        echo '    <IfModule mod_php7.c>'; \
        echo '        php_admin_flag engine off'; \
        echo '    </IfModule>'; \
        echo '    <IfModule mod_php8.c>'; \
        echo '        php_admin_flag engine off'; \
        echo '    </IfModule>'; \
        echo ''; \
        echo '    <IfModule mod_mime.c>'; \
        echo '        RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phps'; \
        echo '        AddType video/mp4 .mp4'; \
        echo '    </IfModule>'; \
        echo ''; \
        echo '    <IfModule mod_headers.c>'; \
        echo '        Header always set X-Content-Type-Options "nosniff"'; \
        echo '        <FilesMatch "(?i)\.(jpg|jpeg|png|webp|gif|mp4)$">'; \
        echo '            Header set Content-Security-Policy "default-src '\''none'\''"'; \
        echo '        </FilesMatch>'; \
        echo '    </IfModule>'; \
        echo '</Directory>'; \
    } > /etc/apache2/conf-available/z-sanstha-uploads.conf \
    && a2enconf z-sanstha-hardening z-sanstha-uploads \
    && { \
        echo '<VirtualHost *:80>'; \
        echo '    DocumentRoot /var/www/html'; \
        echo '    Alias /backend-php-mysql /var/www/html'; \
        echo ''; \
        echo '    <Directory /var/www/html>'; \
        echo '        Options -Indexes +FollowSymLinks'; \
        echo '        AllowOverride All'; \
        echo '        Require all granted'; \
        echo '    </Directory>'; \
        echo ''; \
        echo '    <Directory "/var/www/html/uploads">'; \
        echo '        AllowOverride None'; \
        echo '    </Directory>'; \
        echo ''; \
        echo '    ErrorLog /dev/stderr'; \
        echo '    CustomLog /dev/stdout combined'; \
        echo '</VirtualHost>'; \
    } > /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Copy startup entrypoint separately and normalize LF line endings in case of Windows CRLF checkout
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod 755 /usr/local/bin/docker-entrypoint.sh

# Copy backend application source and .htaccess protections (filtered by backend-php-mysql/.dockerignore)
COPY . /var/www/html/
RUN rm -f /var/www/html/docker-entrypoint.sh

# Create empty upload subdirectories and enforce least-privilege ownership:
# application code is read-only to www-data; upload directories (excluding uploads/.htaccess) are writable
RUN mkdir -p /var/www/html/uploads/announcements \
             /var/www/html/uploads/events \
             /var/www/html/uploads/gallery \
             /var/www/html/uploads/initiatives \
             /var/www/html/uploads/officials \
             /var/www/html/uploads/pages \
             /var/www/html/uploads/reports \
             /var/www/html/uploads/schemes \
             /var/www/html/uploads/videos \
    && chown -R root:www-data /var/www/html \
    && find /var/www/html -type d -exec chmod 755 {} + \
    && find /var/www/html -type f -exec chmod 644 {} + \
    && chown -R www-data:www-data /var/www/html/uploads \
    && chown root:www-data /var/www/html/uploads/.htaccess \
    && chmod 644 /var/www/html/uploads/.htaccess \
    && apache2ctl -t

EXPOSE 80

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["apache2-foreground"]
