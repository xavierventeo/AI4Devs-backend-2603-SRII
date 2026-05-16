import {
    calculateAverageScore,
    getCandidatesByPositionId,
    PositionNotFoundError,
} from './positionService';
import { Position } from '../../domain/models/Position';

jest.mock('../../domain/models/Position');

const mockFindWithApplicationsAndCandidates =
    Position.findWithApplicationsAndCandidates as jest.MockedFunction<
        typeof Position.findWithApplicationsAndCandidates
    >;

describe('positionService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('calculateAverageScore', () => {
        it('returns correct average with multiple scored interviews (T-4)', () => {
            expect(
                calculateAverageScore([{ score: 5 }, { score: 4 }])
            ).toBe(4.5);
        });

        it('returns null when no interview has score (T-5)', () => {
            expect(calculateAverageScore([])).toBeNull();
            expect(calculateAverageScore([{ score: null }])).toBeNull();
        });

        it('ignores interviews with null score in average (T-6)', () => {
            expect(
                calculateAverageScore([{ score: 4 }, { score: null }, { score: 6 }])
            ).toBe(5);
        });
    });

    describe('getCandidatesByPositionId', () => {
        it('returns mapped candidates for position with applications (T-1)', async () => {
            mockFindWithApplicationsAndCandidates.mockResolvedValue({
                id: 1,
                applications: [
                    {
                        candidate: { firstName: 'John', lastName: 'Doe' },
                        interviewStep: { name: 'Technical Interview' },
                        interviews: [{ score: 5 }],
                    },
                ],
            } as any);

            const result = await getCandidatesByPositionId(1);

            expect(result).toEqual([
                {
                    fullName: 'John Doe',
                    currentInterviewStep: 'Technical Interview',
                    averageScore: 5,
                },
            ]);
        });

        it('returns empty array for position without applications (T-2)', async () => {
            mockFindWithApplicationsAndCandidates.mockResolvedValue({
                id: 1,
                applications: [],
            } as any);

            const result = await getCandidatesByPositionId(1);

            expect(result).toEqual([]);
        });

        it('throws PositionNotFoundError when position does not exist (T-3)', async () => {
            mockFindWithApplicationsAndCandidates.mockResolvedValue(null);

            await expect(getCandidatesByPositionId(999)).rejects.toThrow(
                PositionNotFoundError
            );
        });
    });
});
