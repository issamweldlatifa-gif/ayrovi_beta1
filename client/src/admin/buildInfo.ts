/**
 * هوية البنية — تُستبدل آلياً في CI (commit + تاريخ UTC) قبل كل بنية.
 * الAPK/EXE اللي يعرض 'dev' = بنية محلية قديمة، ماشي آخر بنية CI.
 */
export const BUILD_INFO = { id: 'dev', at: '' } as const;
