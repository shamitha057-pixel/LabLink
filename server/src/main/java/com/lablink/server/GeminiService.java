
package com.lablink.server;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    @Value("${gemini.api.model}")
    private String model;

    private final RestClient restClient = RestClient.create();
    private final ObjectMapper objectMapper;

    public GeminiService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String getRecommendations(
            String projectDescription,
            List<Map<String, Object>> equipment) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                "Gemini API key is not configured."
            );
        }

        try {
            String inventory = objectMapper.writeValueAsString(equipment);

            String prompt = """
                You are LabLink AI, an intelligent university laboratory
                equipment recommendation assistant.

                A student wants to complete this project:
                %s

                Here is the actual LabLink equipment inventory:
                %s

                Instructions:
                1. Recommend only equipment present in this inventory.
                2. Never invent equipment or equipment IDs.
                3. Recommend only items with availableQuantity greater than zero.
                4. Explain why each recommended item is useful.
                5. Mention the daily rental price.
                6. If an item has zero availability, clearly say it is unavailable
                   if it is relevant to the project.
                7. If no suitable equipment exists, explain that honestly.
                8. Suggest a suitable workspace only if supported by the
                   available information. Do not invent workspace availability.
                9. Keep the response clear and student-friendly.
                IMPORTANT: All rental prices must be displayed in Indian Rupees (₹), never in dollars ($). Preserve the exact rental prices provided in the inventory.

                Format the response with headings and bullet points.
                """.formatted(projectDescription, inventory);

            JsonNode response = restClient.post()
                .uri(apiUrl)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "model", model,
                    "input", prompt,
                    "store", false
                ))
                .retrieve()
                .body(JsonNode.class);

            if (response == null) {
                throw new IllegalStateException(
                    "Gemini returned an empty response."
                );
            }

            for (JsonNode step : response.path("steps")) {
                if ("model_output".equals(
                        step.path("type").asText())) {

                    for (JsonNode content : step.path("content")) {
                        if ("text".equals(
                                content.path("type").asText())) {

                            return content.path("text").asText();
                        }
                    }
                }
            }

            throw new IllegalStateException(
                "No recommendation text was returned by Gemini."
            );

        } catch (RestClientResponseException e) {
    throw new IllegalStateException(
        "Gemini API request failed: HTTP "
        + e.getStatusCode().value()
        + " - "
        + e.getResponseBodyAsString()
    );

        } catch (Exception e) {
            throw new IllegalStateException(
                "Unable to generate AI recommendations: "
                + e.getMessage(), e
            );
        }
    }

public String getChatResponse(
        String userMessage,
        List<Map<String, String>> history,
        List<Map<String, Object>> equipment) {

    if (apiKey == null || apiKey.isBlank()) {
        throw new IllegalStateException(
            "Gemini API key is not configured."
        );
    }

    try {
        String inventory = objectMapper.writeValueAsString(equipment);

        StringBuilder conversation = new StringBuilder();

        if (history != null) {
            for (Map<String, String> message : history) {
                String role = message.get("role");
                String content = message.get("content");

                if (content == null || content.isBlank()) {
                    continue;
                }

                if ("user".equals(role) || "assistant".equals(role)) {
                    conversation.append(
                        "user".equals(role) ? "Student: " : "LabLink AI: "
                    );
                    conversation.append(content).append("\n");
                }
            }
        }

        String prompt = """
            You are LabLink AI Assistant, a friendly and helpful
            university laboratory resource-sharing assistant.

            Help students with:
            - Finding equipment for their projects.
            - Understanding equipment availability.
            - Understanding rental prices.
            - Finding suitable laboratory workspaces.
            - Learning how equipment and workspace booking works.
            - Understanding faculty approval procedures.
            - Navigating the LabLink platform.

            ACTUAL LABLINK EQUIPMENT INVENTORY:
            %s

            PREVIOUS CONVERSATION:
            %s

            STUDENT'S NEW MESSAGE:
            %s

            IMPORTANT RULES:
            1. Only recommend equipment present in the supplied inventory.
            2. Never invent equipment, IDs, stock quantities or prices.
            3. Only describe equipment as available when its availableQuantity
               is greater than zero.
            4. Always display prices in Indian Rupees (₹).
            5. Do not claim workspace availability is real-time.
            6. Do not invent booking confirmations or faculty approvals.
            7. Maintain context from the previous conversation.
            8. If information is unavailable, be honest.
            9. Politely redirect unrelated questions towards LabLink.
            10. Keep responses friendly, clear and reasonably concise.

            Reply directly to the student's latest message.
            """.formatted(
                inventory,
                conversation.toString(),
                userMessage
            );

        JsonNode response = restClient.post()
            .uri(apiUrl)
            .header("x-goog-api-key", apiKey)
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "model", model,
                "input", prompt,
                "store", false
            ))
            .retrieve()
            .body(JsonNode.class);

        if (response == null) {
            throw new IllegalStateException(
                "Gemini returned an empty response."
            );
        }

        for (JsonNode step : response.path("steps")) {
            if ("model_output".equals(step.path("type").asText())) {
                for (JsonNode content : step.path("content")) {
                    if ("text".equals(content.path("type").asText())) {
                        String reply = content.path("text").asText();

                        if (!reply.isBlank()) {
                            return reply;
                        }
                    }
                }
            }
        }

        throw new IllegalStateException(
            "No chatbot response was returned by Gemini."
        );

    } catch (RestClientResponseException e) {
        throw new IllegalStateException(
            "Gemini API request failed: HTTP "
            + e.getStatusCode().value()
            + " - " + e.getResponseBodyAsString()
        );

    } catch (Exception e) {
        throw new IllegalStateException(
            "Unable to generate chatbot response: " + e.getMessage(), e
        );
    }
}

}
