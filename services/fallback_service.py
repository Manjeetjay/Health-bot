def generate_fallback_response(symptoms: str) -> dict[str, list[str]]:
    symptom_text = symptoms.lower()
    rules = {
        "fever": ("Possible viral infection", ["Drink fluids", "Rest", "Monitor temperature"]),
        "headache": ("Possible dehydration or tension headache", ["Hydrate", "Rest in a quiet room"]),
        "cough": ("Possible common cold", ["Warm fluids", "Monitor breathing"]),
        "body pain": ("Possible general infection", ["Rest", "Use light activity only if comfortable"]),
        "sore throat": ("Possible throat irritation or infection", ["Warm liquids", "Avoid irritants"]),
    }

    conditions: list[str] = []
    recommendations: list[str] = []
    for keyword, (condition, advice) in rules.items():
        if keyword in symptom_text:
            conditions.append(condition)
            recommendations.extend(advice)

    if not conditions:
        conditions = ["General illness"]
        recommendations = ["Hydrate", "Monitor symptoms", "Visit a doctor if symptoms continue"]

    unique_conditions = list(dict.fromkeys(conditions))
    unique_recommendations = list(dict.fromkeys(recommendations))
    return {
        "possible_conditions": unique_conditions,
        "recommendations": unique_recommendations,
    }
