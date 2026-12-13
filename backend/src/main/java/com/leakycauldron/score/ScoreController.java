package com.leakycauldron.score;

import com.leakycauldron.score.ScoreDtos.ScoreResponse;
import com.leakycauldron.score.ScoreDtos.SubmitScoreRequest;
import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/scores")
public class ScoreController {

    private static final int MAX_LIMIT = 50;

    private final ScoreRepository repository;

    public ScoreController(ScoreRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ScoreResponse> top(@RequestParam(defaultValue = "10") int limit) {
        int size = Math.clamp(limit, 1, MAX_LIMIT);
        List<Score> scores = repository.findAllByOrderByGoldDescDaysSurvivedDescCreatedAtAsc(PageRequest.of(0, size));
        List<ScoreResponse> out = new ArrayList<>(scores.size());
        for (int i = 0; i < scores.size(); i++) {
            out.add(ScoreResponse.of(scores.get(i), i + 1));
        }
        return out;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ScoreResponse submit(@Valid @RequestBody SubmitScoreRequest req) {
        Score saved = repository.save(new Score(req.playerName().strip(), req.gold(), req.daysSurvived(),
                req.customersServed(), req.customersLost()));
        int rank = (int) repository.countByGoldGreaterThan(saved.getGold()) + 1;
        return ScoreResponse.of(saved, rank);
    }
}
