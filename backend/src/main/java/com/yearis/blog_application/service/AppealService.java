package com.yearis.blog_application.service;

import com.yearis.blog_application.payload.request.AppealRequest;
import com.yearis.blog_application.payload.request.AppealReviewRequest;
import com.yearis.blog_application.payload.request.ContentAppealRequest;
import com.yearis.blog_application.payload.response.AppealResponse;

import java.util.List;

public interface AppealService {

    AppealResponse createAppeal(AppealRequest request);

    AppealResponse appealPost(Long postId, ContentAppealRequest request);

    AppealResponse appealComment(Long commentId, ContentAppealRequest request);

    List<AppealResponse> getMyAppeals();

    List<AppealResponse> getPendingAppeals();

    List<AppealResponse> getResolvedAppeals();

    List<AppealResponse> getAllAppeals();

    AppealResponse reviewAppeal(Long appealId, AppealReviewRequest request);
}
