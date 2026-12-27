package com.yearis.blog_application.service;

import java.util.Map;

import org.springframework.web.multipart.MultipartFile;

public interface CloudinaryService {
    
    Map<String, String> uploadAvatar(MultipartFile file, Long userId);

    void deleteImage(String publicId);
}
