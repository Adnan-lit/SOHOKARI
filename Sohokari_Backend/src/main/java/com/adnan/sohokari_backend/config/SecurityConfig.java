package com.adnan.sohokari_backend.config;

import com.adnan.sohokari_backend.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    /** Comma-separated origins for the Next.js web app and local/mobile tooling. */
    @Value("${app.cors.allowed-origins:http://localhost:3000,http://127.0.0.1:3000}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Health check — public
                        .requestMatchers("/api/v1/health").permitAll()
                        // Public endpoints — auth (excluding admin registration)
                        .requestMatchers("/api/v1/auth/login").permitAll()
                        .requestMatchers("/api/v1/auth/register/customer").permitAll()
                        .requestMatchers("/api/v1/auth/register/provider").permitAll()
                        .requestMatchers("/api/v1/auth/refresh-token").permitAll()
                        // Only an existing admin may create another one
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/register/admin").hasRole("ADMIN")
                        .requestMatchers("/api/v1/services/search").permitAll()
                        .requestMatchers("/api/v1/providers/nearby").permitAll()
                        .requestMatchers("/api/v1/providers/search").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/providers/{id}").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/reviews/provider/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/reviews/booking/**").permitAll()
                        .requestMatchers("/uploads/**").permitAll()
                        // Signed, expiring links to private documents: the signature is the permission
                        .requestMatchers(HttpMethod.GET, "/api/v1/files/private/**").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        // Authenticated endpoints — explicitly allow all review methods
                        .requestMatchers("/api/v1/reviews/**").authenticated()
                        .requestMatchers("/api/v1/recommendations/**").authenticated()
                        .requestMatchers("/api/v1/matching/**").authenticated()
                        .requestMatchers("/api/v1/ai/**").authenticated()
                        .requestMatchers("/api/v1/scheduling/**").authenticated()
                        .requestMatchers("/api/v1/activity/**").authenticated()
                        .requestMatchers("/ws/**").permitAll()

                        // Everything else needs auth
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
        org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Refresh-Token"));
        configuration.setAllowCredentials(true);
        org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}