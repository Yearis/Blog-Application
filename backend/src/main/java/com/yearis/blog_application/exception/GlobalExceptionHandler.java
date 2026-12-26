package com.yearis.blog_application.exception;

import com.yearis.blog_application.exception.response.ErrorResponse;
import io.jsonwebtoken.JwtException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AccountExpiredException;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ErrorResponse> handleBadRequestException(BadRequestException exception, WebRequest webRequest) {

        // create a new ErrorResponse
        ErrorResponse error = new ErrorResponse();

        error.setStatusCode(HttpStatus.BAD_REQUEST.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ResourceConflictException.class)
    public ResponseEntity<ErrorResponse> handleConflict(ResourceConflictException exception, WebRequest webRequest) {

        // create a new ErrorResponse
        ErrorResponse error = new ErrorResponse();

        error.setStatusCode(HttpStatus.CONFLICT.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.CONFLICT);
    }


    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleResourceNotFoundException(ResourceNotFoundException exception, WebRequest webRequest) {

        // create a new ErrorResponse
        ErrorResponse error = new ErrorResponse();

        error.setStatusCode(HttpStatus.NOT_FOUND.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(UnauthorizedAccessException.class)
    public ResponseEntity<ErrorResponse> handleUnauthorizedAccessException(UnauthorizedAccessException exception, WebRequest webRequest) {

        // create a new ErrorResponse
        ErrorResponse error = new ErrorResponse();

        error.setStatusCode(HttpStatus.FORBIDDEN.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(UnAuthenticatedException.class)
    public ResponseEntity<ErrorResponse> handleUnAuthenticatedException(UnAuthenticatedException exception, WebRequest webRequest) {

        // create a new ErrorResponse
        ErrorResponse error = new ErrorResponse();

        error.setStatusCode(HttpStatus.UNAUTHORIZED.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(AccountExpiredException.class)
    public ResponseEntity<ErrorResponse> handleAccountExpired(WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.FORBIDDEN.value());
        error.setMessage("Your account has been deleted.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(LockedException.class)
    public ResponseEntity<ErrorResponse> handleLocked(WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.FORBIDDEN.value());
        error.setMessage("Your account has been banned.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ErrorResponse> handleDisabled(WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.UNAUTHORIZED.value());
        error.setMessage("Your email is not verified. Please verify your email first.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(CredentialsExpiredException.class)
    public ResponseEntity<ErrorResponse> handleCredentialsExpired(WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.UNAUTHORIZED.value());
        error.setMessage("Your session has expired. Please log in again.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationExceptions(MethodArgumentNotValidException exception, WebRequest webRequest) {

        String messages = exception.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> fieldError.getField() + ": " + fieldError.getDefaultMessage())
                .collect(Collectors.joining("; "));

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.BAD_REQUEST.value());
        error.setMessage(messages);
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(UsernameNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUsernameNotFoundException(UsernameNotFoundException exception, WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.NOT_FOUND.value());
        error.setMessage(exception.getMessage());
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(JwtException.class)
    public ResponseEntity<ErrorResponse> handleJwtException(JwtException exception, WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.UNAUTHORIZED.value());
        error.setMessage("Invalid or expired token. Please log in again.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException exception, WebRequest webRequest) {

        ErrorResponse error = new ErrorResponse();
        error.setStatusCode(HttpStatus.CONFLICT.value());
        error.setMessage("Request conflicted with existing data. Please try again.");
        error.setTimeStamp(LocalDateTime.now());
        error.setDetails(webRequest.getDescription(false));

        return new ResponseEntity<>(error, HttpStatus.CONFLICT);
    }
}
