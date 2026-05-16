import { Request, Response } from 'express';
import { updateCandidateStageHandler } from './candidateController';
import {
    updateCandidateStage,
    CandidateNotFoundError,
    ApplicationNotFoundError,
    InterviewStepFlowMismatchError,
} from '../../application/services/candidateService';

jest.mock('../../application/services/candidateService');

const mockUpdateCandidateStage = updateCandidateStage as jest.MockedFunction<
    typeof updateCandidateStage
>;

const createMockResponse = () => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe('candidateController.updateCandidateStageHandler', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns 200 with expected structure for valid request (T-8)', async () => {
        const result = {
            applicationId: 1,
            candidateId: 1,
            positionId: 1,
            currentInterviewStepId: 3,
            currentInterviewStep: 'Manager Interview',
        };
        mockUpdateCandidateStage.mockResolvedValue(result);

        const req = {
            params: { id: '1' },
            body: { positionId: 1, interviewStepId: 3 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        expect(res.json).toHaveBeenCalledWith(result);
    });

    it('returns 404 when candidate not found (T-9)', async () => {
        mockUpdateCandidateStage.mockRejectedValue(new CandidateNotFoundError());

        const req = {
            params: { id: '999' },
            body: { positionId: 1, interviewStepId: 1 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Candidate not found' });
    });

    it('returns 404 when application not found (T-10)', async () => {
        mockUpdateCandidateStage.mockRejectedValue(new ApplicationNotFoundError());

        const req = {
            params: { id: '1' },
            body: { positionId: 99, interviewStepId: 1 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Application not found' });
    });

    it('returns 400 for non-numeric id (T-11)', async () => {
        const req = {
            params: { id: 'abc' },
            body: { positionId: 1, interviewStepId: 1 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('returns 400 when interview step is from another flow (T-12)', async () => {
        mockUpdateCandidateStage.mockRejectedValue(new InterviewStepFlowMismatchError());

        const req = {
            params: { id: '1' },
            body: { positionId: 1, interviewStepId: 99 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            error: 'Interview step does not belong to the position interview flow',
        });
    });

    it('does not expose sensitive candidate fields (T-13)', async () => {
        mockUpdateCandidateStage.mockResolvedValue({
            applicationId: 1,
            candidateId: 1,
            positionId: 1,
            currentInterviewStepId: 3,
            currentInterviewStep: 'Manager Interview',
        });

        const req = {
            params: { id: '1' },
            body: { positionId: 1, interviewStepId: 3 },
        } as unknown as Request;
        const res = createMockResponse();

        await updateCandidateStageHandler(req, res);

        const responseBody = (res.json as jest.Mock).mock.calls[0][0];
        expect(responseBody).not.toHaveProperty('email');
        expect(responseBody).not.toHaveProperty('phone');
        expect(responseBody).not.toHaveProperty('address');
    });
});
