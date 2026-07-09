package com.yearis.blog_application.exception;

public class InvalidOtpException extends BadRequestException {
    public InvalidOtpException(String message) {
        super(message);
    }
}
