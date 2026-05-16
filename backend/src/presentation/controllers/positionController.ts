import { Request, Response } from 'express';
import {
    getCandidatesByPositionId,
    PositionNotFoundError,
} from '../../application/services/positionService';

export const getCandidatesByPosition = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id, 10);

        if (isNaN(id) || id <= 0) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const candidates = await getCandidatesByPositionId(id);
        res.json(candidates);
    } catch (error) {
        if (error instanceof PositionNotFoundError) {
            return res.status(404).json({ error: 'Position not found' });
        }

        res.status(500).json({ error: 'Internal Server Error' });
    }
};
