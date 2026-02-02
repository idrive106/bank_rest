package com.example.bankcards.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Обслуживание статических ресурсов из папки frontend
        registry.addResourceHandler("/**")
                .addResourceLocations("file:./frontend/", "classpath:/static/");
        
        // Обслуживание специфичных ресурсов
        registry.addResourceHandler("/css/**")
                .addResourceLocations("file:./frontend/css/", "classpath:/static/css/");
                
        registry.addResourceHandler("/js/**")
                .addResourceLocations("file:./frontend/js/", "classpath:/static/js/");
                
        registry.addResourceHandler("/images/**", "/img/**")
                .addResourceLocations("file:./frontend/images/", "file:./frontend/img/", "classpath:/static/images/", "classpath:/static/img/");
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // Маршрут для главной страницы.
        // Остальные HTML-страницы (dashboard.html, register.html и т.п.)
        // отдаются как статические ресурсы без дополнительного форварда,
        // чтобы избежать рекурсивных переадресаций и 500 ошибок.
        registry.addViewController("/").setViewName("forward:/index.html");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(false);
    }
}