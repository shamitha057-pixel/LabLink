
package com.lablink.server;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AIRecommendationController {

    private final GeminiService geminiService;
    private final EquipmentService equipmentService;

    public AIRecommendationController(
            GeminiService geminiService,
            EquipmentService equipmentService) {
        this.geminiService = geminiService;
        this.equipmentService = equipmentService;
    }

    public record RecommendationRequest(
        @NotBlank(message = "Project description is required.")
        @Size(max = 2000, message = "Description must be under 2000 characters.")
        String projectDescription
    ) {}

    @PostMapping("/recommendations")
    public ResponseEntity<?> getRecommendations(
            @Valid @RequestBody RecommendationRequest request) {

        try {
            String recommendations = geminiService.getRecommendations(
                request.projectDescription(),
                equipmentService.getAllEquipment()
            );

            return ResponseEntity.ok(
                Map.of("recommendations", recommendations)
            );

        } catch (Exception e) {
    e.printStackTrace();

    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
        .body(Map.of(
            "error", "Unable to generate recommendations right now."
        ));
}
            }
        }
