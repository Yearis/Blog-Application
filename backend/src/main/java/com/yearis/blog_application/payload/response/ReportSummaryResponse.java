package com.yearis.blog_application.payload.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReportSummaryResponse {

    private Long targetId;
    private String targetLabel;
    private long reportCount;
    private LocalDateTime latestReport;
}
