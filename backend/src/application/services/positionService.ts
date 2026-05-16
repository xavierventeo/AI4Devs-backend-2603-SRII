import { Position } from '../../domain/models/Position';

export interface PositionCandidateResponse {
    fullName: string;
    currentInterviewStep: string;
    averageScore: number | null;
}

export class PositionNotFoundError extends Error {
    constructor() {
        super('Position not found');
        this.name = 'PositionNotFoundError';
        Object.setPrototypeOf(this, PositionNotFoundError.prototype);
    }
}

export const calculateAverageScore = (
    interviews: { score: number | null }[]
): number | null => {
    const scores = interviews
        .map((interview) => interview.score)
        .filter((score): score is number => score !== null && score !== undefined);

    if (scores.length === 0) {
        return null;
    }

    const sum = scores.reduce((total, score) => total + score, 0);
    return Math.round((sum / scores.length) * 10) / 10;
};

export const getCandidatesByPositionId = async (
    id: number
): Promise<PositionCandidateResponse[]> => {
    const position = await Position.findWithApplicationsAndCandidates(id);

    if (!position) {
        throw new PositionNotFoundError();
    }

    return position.applications.map((application) => ({
        fullName: `${application.candidate.firstName} ${application.candidate.lastName}`,
        currentInterviewStep: application.interviewStep.name,
        averageScore: calculateAverageScore(application.interviews),
    }));
};
