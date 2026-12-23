package com.yearis.blog_application;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class BcryptGeneratorTest {

    @Test
    public void generateHash() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String password = "Password@admin1";
        String hash = encoder.encode(password);
        System.out.println("=========================================");
        System.out.println("BCrypt Hash for '" + password + "':");
        System.out.println(hash);
        System.out.println("=========================================");
    }
}
