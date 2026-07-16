package com.yearis.blog_application.payload.request;

import com.yearis.blog_application.enums.ReportCriteria;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateReportRequest {

    @NotNull(message = "Report criteria is required")
    private ReportCriteria criteria;
}
