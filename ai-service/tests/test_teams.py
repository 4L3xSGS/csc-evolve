from app.teams import execute_team, optimize_team

def test_execute_team_has_four_specialists():
    team = execute_team()
    assert len(team.members) == 4
    assert {m.name for m in team.members} == {
        "Process Designer", "Automation Architect", "Implementation Planner", "Quality Reviewer"
    }

def test_optimize_team_has_five_specialists():
    team = optimize_team()
    assert len(team.members) == 5
    assert "Deloitte Practice Analyst" in {m.name for m in team.members}
    assert "Accenture Practice Analyst" in {m.name for m in team.members}
