import { validateUpdateStageData } from './validator';

describe('validateUpdateStageData', () => {
    it('rejects body without positionId (T-5)', () => {
        expect(() => validateUpdateStageData({ interviewStepId: 1 })).toThrow(
            'positionId and interviewStepId are required'
        );
    });

    it('rejects body without interviewStepId (T-6)', () => {
        expect(() => validateUpdateStageData({ positionId: 1 })).toThrow(
            'positionId and interviewStepId are required'
        );
    });

    it('rejects non-numeric or non-positive values (T-7)', () => {
        expect(() => validateUpdateStageData({ positionId: 0, interviewStepId: 1 })).toThrow(
            'Invalid request body'
        );
        expect(() => validateUpdateStageData({ positionId: 1, interviewStepId: -1 })).toThrow(
            'Invalid request body'
        );
        expect(() => validateUpdateStageData({ positionId: 'abc', interviewStepId: 1 })).toThrow(
            'Invalid request body'
        );
    });

    it('returns parsed integers for valid body', () => {
        expect(validateUpdateStageData({ positionId: 1, interviewStepId: 3 })).toEqual({
            positionId: 1,
            interviewStepId: 3,
        });
    });
});
