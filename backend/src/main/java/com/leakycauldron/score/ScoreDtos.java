package com.leakycauldron.score;

import jakarta.validation.constraints.*;
import java.time.Instant;

public final class ScoreDtos {
    private ScoreDtos() {
    }

    public record SubmitScoreRequest(
            @NotBlank @Size(max = 20) String playerName,
            @Min(0) @Max(10_000_000) int gold,
            @Min(1) @Max(10_000) int daysSurvived,
            @Min(0) int customersServed,
            @Min(0) int customersLost) {
    }

    public record ScoreResponse(
            long id, int rank, String playerName, int gold, int daysSurvived,
            int customersServed, int customersLost, Instant createdAt) {

        static ScoreResponse of(Score s, int rank) {
            return new ScoreResponse(s.getId(), rank, s.getPlayerName(), s.getGold(), s.getDaysSurvived(),
                    s.getCustomersServed(), s.getCustomersLost(), s.getCreatedAt());
        }
    }
}
