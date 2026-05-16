import { Request, Response } from 'express';
import { getCandidatesByPosition } from './positionController';
import {
    getCandidatesByPositionId,
    PositionNotFoundError,
} from '../../application/services/positionService';

jest.mock('../../application/services/positionService');

const mockGetCandidatesByPositionId =
    getCandidatesByPositionId as jest.MockedFunction<
        typeof getCandidatesByPositionId
    >;

const createMockResponse = () => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe('positionController', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns 200 with candidates for valid position (T-9)', async () => {
        const candidates = [
            {
                fullName: 'John Doe',
                currentInterviewStep: 'Technical Interview',
                averageScore: 4.5,
            },
        ];
        mockGetCandidatesByPositionId.mockResolvedValue(candidates);

        const req = { params: { id: '1' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith(candidates);
    });

    it('returns 404 when position not found (T-10)', async () => {
        mockGetCandidatesByPositionId.mockRejectedValue(
            new PositionNotFoundError()
        );

        const req = { params: { id: '999' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Position not found' });
    });

    it('returns 400 for non-numeric id (T-11)', async () => {
        const req = { params: { id: 'abc' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockGetCandidatesByPositionId).not.toHaveBeenCalled();
    });

    it('returns 400 for zero or negative id (T-8)', async () => {
        const req = { params: { id: '0' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
    });

    it('does not expose sensitive fields in response (T-12)', async () => {
        mockGetCandidatesByPositionId.mockResolvedValue([
            {
                fullName: 'John Doe',
                currentInterviewStep: 'Technical Interview',
                averageScore: 4.5,
            },
        ]);

        const req = { params: { id: '1' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        const responseBody = (res.json as jest.Mock).mock.calls[0][0];
        expect(responseBody[0]).toEqual({
            fullName: 'John Doe',
            currentInterviewStep: 'Technical Interview',
            averageScore: 4.5,
        });
        expect(responseBody[0]).not.toHaveProperty('email');
        expect(responseBody[0]).not.toHaveProperty('phone');
        expect(responseBody[0]).not.toHaveProperty('address');
        expect(responseBody[0]).not.toHaveProperty('id');
    });

    it('returns 200 with empty array when no applications (T-13)', async () => {
        mockGetCandidatesByPositionId.mockResolvedValue([]);

        const req = { params: { id: '1' } } as unknown as Request;
        const res = createMockResponse();

        await getCandidatesByPosition(req, res);

        expect(res.json).toHaveBeenCalledWith([]);
    });
});
