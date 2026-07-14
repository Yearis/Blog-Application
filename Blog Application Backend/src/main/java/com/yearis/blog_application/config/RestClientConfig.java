package com.yearis.blog_application.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    @Value("${hf.token}")
    private String hfToken;

    @Bean
    public RestClient huggingFaceClient() {

        return RestClient.builder()
                .baseUrl("https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2")
                .defaultHeader("Authorization", "Bearer " + hfToken)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    @Value("${qdrant.url}")
    private String qdrantUrl;

    @Bean
    public RestClient qdrantClient() {

        return RestClient.builder()
                .baseUrl(qdrantUrl)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }
}
