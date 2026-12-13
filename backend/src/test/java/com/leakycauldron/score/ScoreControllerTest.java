package com.leakycauldron.score;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class ScoreControllerTest {

    @Autowired
    WebApplicationContext context;

    @Autowired
    ScoreRepository repository;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    private void submit(String name, int gold, int days) throws Exception {
        mvc.perform(post("/api/scores").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"playerName":"%s","gold":%d,"daysSurvived":%d,"customersServed":5,"customersLost":1}
                        """.formatted(name, gold, days)))
                .andExpect(status().isCreated());
    }

    @Test
    void returnsScoresRankedByGold() throws Exception {
        submit("Tom", 120, 2);
        submit("Hannah", 450, 4);
        submit("Ernie", 300, 3);

        mvc.perform(get("/api/scores?limit=2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].playerName").value("Hannah"))
                .andExpect(jsonPath("$[0].rank").value(1))
                .andExpect(jsonPath("$[1].playerName").value("Ernie"));
    }

    @Test
    void submitReturnsRank() throws Exception {
        submit("Tom", 500, 5);
        mvc.perform(post("/api/scores").contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerName\":\"Ernie\",\"gold\":200,\"daysSurvived\":2,\"customersServed\":3,\"customersLost\":4}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rank").value(2));
    }

    @Test
    void rejectsBlankName() throws Exception {
        mvc.perform(post("/api/scores").contentType(MediaType.APPLICATION_JSON)
                .content("{\"playerName\":\" \",\"gold\":10,\"daysSurvived\":1,\"customersServed\":0,\"customersLost\":0}"))
                .andExpect(status().isBadRequest());
    }
}
