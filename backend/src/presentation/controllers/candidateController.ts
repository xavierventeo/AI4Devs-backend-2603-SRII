import { Request, Response } from 'express';
import {
    addCandidate,
    findCandidateById,
    updateCandidateStage,
    CandidateNotFoundError,
    ApplicationNotFoundError,
    InterviewStepFlowMismatchError,
} from '../../application/services/candidateService';

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStageHandler = async (req: Request, res: Response) => {
    try {
        const candidateId = parseInt(req.params.id, 10);

        if (isNaN(candidateId) || candidateId <= 0) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const result = await updateCandidateStage(candidateId, req.body);
        res.json(result);
    } catch (error) {
        if (error instanceof CandidateNotFoundError) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        if (error instanceof ApplicationNotFoundError) {
            return res.status(404).json({ error: 'Application not found' });
        }
        if (error instanceof InterviewStepFlowMismatchError) {
            return res.status(400).json({
                error: 'Interview step does not belong to the position interview flow',
            });
        }
        if (error instanceof Error) {
            if (
                error.message === 'positionId and interviewStepId are required' ||
                error.message === 'Invalid request body'
            ) {
                return res.status(400).json({ error: error.message });
            }
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export { addCandidate };