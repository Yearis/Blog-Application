package com.yearis.blog_application.service.impl;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.yearis.blog_application.exception.BadRequestException;
import com.yearis.blog_application.service.CloudinaryService;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CloudinaryServiceImpl implements CloudinaryService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

    private static final List<String> ALLOWED_TYPES = List.of(
            "image/jpeg", "image/png", "image/webp"
    );

    private final Cloudinary cloudinary;

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, String> uploadAvatar(MultipartFile file, Long userId) {


        
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file cannot be empty");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("Image size must be 5 MB or less");
        }

        if (file.getContentType() == null || !ALLOWED_TYPES.contains(file.getContentType())) {
            throw new BadRequestException("Only JPEG, PNG, and WebP images are allowed");
        }

        try {
            Map<String, Object> result = cloudinary.uploader().upload(
                    file.getBytes(),

                    ObjectUtils.asMap(
                            "folder", "nexus/avatars",
                            "public_id", "user_" + userId,
                            "overwrite", true,
                            "resource_type", "image"
                    )
            );

            return Map.of(
                    "url", result.get("secure_url").toString(),
                    "publicId", result.get("public_id").toString()
            );
        } catch (IOException e) {
            throw new BadRequestException("Failed to upload image. Please try again.");
        }
    }

    @Override
    public void deleteImage(String publicId) {

        if (publicId == null || publicId.isBlank()) {
            return;
        }

        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
        } catch (IOException e) {
            // Log if you want, but don't fail the user request
        }
    }
}
