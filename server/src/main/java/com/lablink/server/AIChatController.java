
package com.lablink.server;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AIChatController {

    private final GeminiService geminiService;
    private final EquipmentService equipmentService;

    public AIChatController(
            GeminiService geminiService,
            EquipmentService equipmentService) {
        this.geminiService = geminiService;
        this.equipmentService = equipmentService;
    }

    public record ChatMessage(
        @NotBlank(message = "Message content cannot be empty.")
        @Size(max = 2000, message = "Message is too long.")
        String role,

        @NotBlank(message = "Message content cannot be empty.")
        @Size(max = 2000, message = "Message is too long.")
        String content
    ) {}

    public record ChatRequest(
        @NotBlank(message = "Message is required.")
        @Size(max = 2000, message = "Message must be under 2000 characters.")
        String message,

        @Size(max = 10, message = "Conversation history is too long.")
        List<@Valid ChatMessage> history
    ) {}

    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @Valid @RequestBody ChatRequest request) {

        try {
            List<Map<String, String>> history =
                request.history() == null
                    ? List.of()
                    : request.history().stream()
                        .map(message -> Map.of(
                            "role", message.role(),
                            "content", message.content()
                        ))
                        .toList();

            String reply = geminiService.getChatResponse(
                request.message(),
                history,
                equipmentService.getAllEquipment()
            );

            return ResponseEntity.ok(
                Map.of("reply", reply)
            );

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.status(
                HttpStatus.SERVICE_UNAVAILABLE
            ).body(
                Map.of(
                    "error",
                    "LabLink AI is temporarily unavailable. Please try again."
                )
            );
        }
    }
}
