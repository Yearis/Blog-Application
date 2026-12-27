package com.yearis.blog_application.security;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.jspecify.annotations.NonNull;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.authentication.AccountStatusUserDetailsChecker;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    private final UserDetailsService userDetailsService;

    private final HandlerExceptionResolver exceptionResolver;

    private final AccountStatusUserDetailsChecker detailsChecker = new AccountStatusUserDetailsChecker();

    public JwtAuthenticationFilter(
            JwtService jwtService,
            @Lazy UserDetailsService userDetailsService,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver exceptionResolver) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.exceptionResolver = exceptionResolver;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        // final String authHeader = request.getHeader("Authorization");
        // final String jwt;
        // final String userEmail;

        // if (authHeader != null && authHeader.startsWith("Bearer ")) {
        //     jwt = authHeader.substring(7);
        // } else if (request.getParameter("token") != null) {
        //     jwt = request.getParameter("token");
        // } else {
        //     filterChain.doFilter(request, response);
        //     return;
        // }

        final String jwt = extractJwt(request);
        final String userEmail;

        if (jwt == null) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            userEmail = jwtService.extractUserName(jwt);

            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);

                if (jwtService.isTokenValid(jwt, userDetails)) {
                    // Check deleted and unverified status automatically
                    detailsChecker.check(userDetails);

                    // Banned users are read-only: allow GETs, submitting appeals, and logout; block all other writes
                    if (userDetails instanceof UserPrincipal principal && principal.user().isBanned()) {
                        String method = request.getMethod();
                        String path = request.getRequestURI();
                        boolean isAllowedForBanned =
                                "GET".equalsIgnoreCase(method)
                                || ("POST".equalsIgnoreCase(method) && path.contains("/api/appeals"))
                                || ("POST".equalsIgnoreCase(method) && path.endsWith("/api/auth/logout"));

                        if (!isAllowedForBanned) {
                            throw new LockedException("Your account is banned. You can only view content and submit an appeal.");
                        }
                    }

                    // Check custom password/session invalidation version
                    if (userDetails instanceof UserPrincipal principal) {
                        int tokenVersion = jwtService.extractPasswordVersion(jwt);

                        if (tokenVersion != principal.getPasswordVersion()) {
                            throw new CredentialsExpiredException("Session expired.");
                        }
                    }

                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());

                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (JwtException | AuthenticationException ex) {
            SecurityContextHolder.clearContext();
            if (exceptionResolver.resolveException(request, response, null, ex) == null && !response.isCommitted()) {
                throw ex;
            }
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String extractJwt(HttpServletRequest request) {
        // 1. Check HttpOnly cookie (browser / Next.js / SSE)
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if ("access_token".equals(cookie.getName())
                        && cookie.getValue() != null
                        && !cookie.getValue().isBlank()) {
                    return cookie.getValue();
                }
            }
        }

        // 2. Fallback: Authorization header (Swagger / Postman)
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            if (!token.isBlank()) {
                return token;
            }
        }

        return null;
    }
}
