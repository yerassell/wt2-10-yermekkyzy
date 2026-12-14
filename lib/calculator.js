const SCALE = [
    {min: 95, letter: 'A', points: 4.0},
    {min: 90, letter: 'A-', points: 3.67},
    {min: 85, letter: 'B+', points: 3.33},
    {min: 80, letter: 'B', points: 3.0},
    {min: 75, letter: 'B-', points: 2.67},
    {min: 70, letter: 'C+', points: 2.33},
    {min: 65, letter: 'C', points: 2.0},
    {min: 60, letter: 'C-', points: 1.67},
    {min: 55, letter: 'D+', points: 1.33},
    {min: 50, letter: 'D', points: 1.0},
    {min: 25, letter: 'FX', points: 0},
    {min: 0, letter: 'F', points: 0}
];

export function gradeFor(percentage) {
    if (typeof percentage != 'number' || !Number.isFinite(percentage)) {
        throw new TypeError('percentage must be a finite number');
    }
    if (percentage < 0 || percentage > 100) {
        throw new RangeError('percentage must be between 0 and 100')
    }
    for (const band of SCALE) {
        if (percentage >= band.min) return {letter: band.letter, gpaPoints: band.points};
    }
    throw new RangeError('no grade band for percentage');
}

export function calculateGPA(courses) {
    if (!Array.isArray(courses) || courses.length === 0) {
        throw new TypeError('courses must be a non-empty array')
    }

    let creditSum = 0;
    let pointSum = 0;

    const graded = courses.map((course) => {
        const { credits, percentage } = course ?? {};
        if (!Number.isInteger(credits) || credits < 1) {
            throw new TypeError('credits must be a positive integer')
        }
        const {letter, gpaPoints} = gradeFor(percentage);
        creditSum += credits;
        pointSum += credits * gpaPoints;
        return {...course, letter, gpaPoints};
    });

    const gpa = Math.round((pointSum / creditSum) * 100) / 100;
    return {courses: graded, totalCredits: creditSum, gpa};
} 

