package com.wishora.security;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final AuthFilter authFilter;
    private final Environment environment;

    public SecurityConfig(AuthFilter authFilter, Environment environment) {
        this.authFilter = authFilter;
        this.environment = environment;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        boolean isProd = environment.acceptsProfiles(Profiles.of("prod"));

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> {
                auth.requestMatchers(
                        "/api/health",
                        "/actuator/health",
                        "/api/auth/login",
                        "/api/auth/register",
                        "/api/auth/firebase",
                        "/api/auth/config",
                        "/api/auth/google",
                        "/api/auth/forgot-password",
                        "/api/auth/reset-password",
                        "/api/occasions/**",
                        "/api/themes/**",
                        "/api/music/**",
                        "/api/public/**",
                        "/share/**",
                        "/uploads/**",
                        "/videos/**"
                ).permitAll();

                // Read-only uploaded asset downloads remain public for recipient greeting playback
                auth.requestMatchers(HttpMethod.GET, "/api/media/files/**").permitAll();

                // Dev tools strictly disabled in prod
                if (!isProd) {
                    auth.requestMatchers("/h2-console/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll();
                } else {
                    auth.requestMatchers("/h2-console/**").denyAll();
                    auth.requestMatchers("/swagger-ui/**", "/v3/api-docs/**").hasRole("ADMIN");
                }

                // All mutations, uploads, AI generation, video rendering, greetings CRUD, message links CRUD require auth
                auth.requestMatchers("/actuator/**").hasRole("ADMIN");
                auth.requestMatchers("/api/admin/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.POST, "/api/media/upload").authenticated();
                auth.requestMatchers("/api/ai/**", "/api/videos/**", "/api/greetings/**", "/api/message-links/**").authenticated();
                auth.anyRequest().authenticated();
            })
            .exceptionHandling(ex -> ex.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .headers(headers -> {
                headers.contentTypeOptions(opt -> {});
                headers.referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN));
                headers.permissionsPolicyHeader(perm -> perm.policy("camera=(), geolocation=(), microphone=(self)"));
                if (isProd) {
                    headers.httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000));
                    headers.frameOptions(frame -> frame.deny());
                } else {
                    headers.frameOptions(frame -> frame.sameOrigin());
                }
            })
            .addFilterBefore(authFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
