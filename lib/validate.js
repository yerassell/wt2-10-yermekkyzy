const MAX_COURSES = 10
const MAX_NAME_LENGTH = 60

function parseCredits(raw) {
    const text = String(raw ?? '').trim();
    if (text === '') return {error: 'Credits are required'};
    if (!/^\d+$/.test(text)) return {error: 'Credits must be a whole number'};
    const value = Number(text);
    if (value < 1 || value > 10) return {error: 'Credits must be between 1 and 10'};
    return {value};
}

function parsePercentage(raw) {
    const text = String(raw ?? '').trim();
    if (text === '') return {error: 'Percentage is required'};
    const value = Number(text);
    if (!Number.isFinite(value)) return {error: 'Percentage must be a number'};
    if (value < 0 || value > 100) return {error: 'Percentage must be between 0 and 100'};
    return {value};
}

export function validateCalculation(raw = {}) {
    const credits = Array.isArray(raw.credits) ? raw.credits : [];
    const percentages = Array.isArray(raw.percentage) ? raw.percentage : [];
    const names = Array.isArray(raw.name) ? raw.name : [];
    const errors = {};
    const rows = [];

    const rowCount = Math.max(credits.length, percentages.length, names.length, 1);
    for (let i=0; i < rowCount; i+=1) {
        rows.push({
            name: names[i] ?? '',
            credits: credits[i] ?? '',
            percentage: percentages[i] ?? '',
        });
    }

    if (credits.length === 0 && percentages.length === 0) {
        errors.courses = 'Add at least one course';
        return {ok: false, errors, rows, values: null};
    }
    if (credits.length !== percentages.length) {
        errors.courses = 'Every course needs both credits and a percentage';
  }
    if (credits.length > MAX_COURSES) {
        errors.courses = `At most ${MAX_COURSES} courses per calculation`;
    }
    
    const courses = [];
    const limit = Math.min(credits.length, percentages.length);
    for (let i = 0; i < limit; i += 1) {
        const creditsResult = parseCredits(credits[i]);
        if (creditsResult.error) errors[`credits[${i}]`] = creditsResult.error;

        const percentageResult = parsePercentage(percentages[i]);
        if (percentageResult.error) errors[`percentage[${i}]`] = percentageResult.error;
    
        let name = null;
        if (names[i] !== undefined && String(names[i]).trim() !== '') {
            name = String(names[i]).trim();
            if (name.length > MAX_NAME_LENGTH) {
                errors[`name[${i}]`] = `Course name must be at most ${MAX_NAME_LENGTH} characters`;
            }
        }

        const entry = { credits: creditsResult.value, percentage: percentageResult.value };
        if (name) entry.name = name;
        courses.push(entry);
    }
    if (Object.keys(errors).length > 0) {
        return {ok:false, errors, rows, values: null};
    }
    return {ok:true, errors: {}, rows, values: {courses}};
}