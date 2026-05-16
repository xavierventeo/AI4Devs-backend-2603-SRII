import {
    updateCandidateStage,
    CandidateNotFoundError,
    ApplicationNotFoundError,
    InterviewStepFlowMismatchError,
} from './candidateService';
import { getCandidatesByPositionId } from './positionService';
import { Candidate } from '../../domain/models/Candidate';
import { Application } from '../../domain/models/Application';
import { InterviewStep } from '../../domain/models/InterviewStep';
import { Position } from '../../domain/models/Position';

jest.mock('../../domain/models/Candidate');
jest.mock('../../domain/models/Application');
jest.mock('../../domain/models/InterviewStep');
jest.mock('../../domain/models/Position');

const mockCandidateFindOne = Candidate.findOne as jest.MockedFunction<typeof Candidate.findOne>;
const mockFindByCandidateAndPosition =
    Application.findByCandidateAndPosition as jest.MockedFunction<
        typeof Application.findByCandidateAndPosition
    >;
const mockFindByIdInFlow = InterviewStep.findByIdInFlow as jest.MockedFunction<
    typeof InterviewStep.findByIdInFlow
>;
const mockUpdateCurrentInterviewStep =
    Application.updateCurrentInterviewStep as jest.MockedFunction<
        typeof Application.updateCurrentInterviewStep
    >;

describe('candidateService.updateCandidateStage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('updates and returns the correct stage (T-1)', async () => {
        mockCandidateFindOne.mockResolvedValue({ id: 1 } as Candidate);
        mockFindByCandidateAndPosition.mockResolvedValue({
            id: 10,
            position: { interviewFlowId: 1 },
        } as any);
        mockFindByIdInFlow.mockResolvedValue({ id: 3, name: 'Manager Interview' } as any);
        mockUpdateCurrentInterviewStep.mockResolvedValue({
            id: 10,
            interviewStep: { id: 3, name: 'Manager Interview' },
        } as any);

        const result = await updateCandidateStage(1, { positionId: 1, interviewStepId: 3 });

        expect(result).toEqual({
            applicationId: 10,
            candidateId: 1,
            positionId: 1,
            currentInterviewStepId: 3,
            currentInterviewStep: 'Manager Interview',
        });
        expect(mockUpdateCurrentInterviewStep).toHaveBeenCalledWith(10, 3);
    });

    it('throws ApplicationNotFoundError when application does not exist (T-2)', async () => {
        mockCandidateFindOne.mockResolvedValue({ id: 1 } as Candidate);
        mockFindByCandidateAndPosition.mockResolvedValue(null);

        await expect(
            updateCandidateStage(1, { positionId: 99, interviewStepId: 1 })
        ).rejects.toThrow(ApplicationNotFoundError);
    });

    it('throws CandidateNotFoundError when candidate does not exist (T-3)', async () => {
        mockCandidateFindOne.mockResolvedValue(null);

        await expect(
            updateCandidateStage(999, { positionId: 1, interviewStepId: 1 })
        ).rejects.toThrow(CandidateNotFoundError);
    });

    it('throws InterviewStepFlowMismatchError when step is from another flow (T-4)', async () => {
        mockCandidateFindOne.mockResolvedValue({ id: 1 } as Candidate);
        mockFindByCandidateAndPosition.mockResolvedValue({
            id: 10,
            position: { interviewFlowId: 1 },
        } as any);
        mockFindByIdInFlow.mockResolvedValue(null);

        await expect(
            updateCandidateStage(1, { positionId: 1, interviewStepId: 99 })
        ).rejects.toThrow(InterviewStepFlowMismatchError);
    });

    it('updated stage is reflected in GET /positions/:id/candidates response (T-14)', async () => {
        const mockFindWithApplicationsAndCandidates =
            Position.findWithApplicationsAndCandidates as jest.MockedFunction<
                typeof Position.findWithApplicationsAndCandidates
            >;

        mockFindWithApplicationsAndCandidates.mockResolvedValue({
            id: 1,
            applications: [
                {
                    candidate: { firstName: 'John', lastName: 'Doe' },
                    interviewStep: { name: 'Manager Interview' },
                    interviews: [{ score: 5 }],
                },
            ],
        } as any);

        const list = await getCandidatesByPositionId(1);

        expect(list[0].currentInterviewStep).toBe('Manager Interview');
    });
});
