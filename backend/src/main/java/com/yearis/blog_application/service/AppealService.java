package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.AppealRequest;
import com.yearis.blog_application.payload.request.AppealReviewRequest;
import com.yearis.blog_application.payload.response.AppealResponse;

import java.util.List;

public interface AppealService {

    AppealResponse createAppeal(AppealRequest request);

    List<AppealResponse> getMyAppeals();

    List<AppealResponse> getPendingAppeals();

    AppealResponse reviewAppeal(Long appealId, AppealReviewRequest request);
}
