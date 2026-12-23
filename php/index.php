<?php
/**
 * Copyright (c) 2026 Eta Helix. All Rights Reserved.
 * PROPRIETARY & CONFIDENTIAL — DO NOT COPY, REDISTRIBUTE, OR MODIFY WITHOUT WRITTEN PERMISSION.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

abstract class LawExplorerBase
{
    protected string $company = 'Eta Helix';
    protected string $notice = 'Copyright (c) 2026 Eta Helix. All Rights Reserved. DO NOT COPY.';

    abstract public function getAbstract(): array;
}

final class LawExplorerService extends LawExplorerBase
{
    public function getAbstract(): array
    {
        return [
            'app' => 'LawExplorer',
            'company' => $this->company,
            'notice' => $this->notice,
            'abstract' => 'LawExplorer is an AI-powered Indian legal assistant and Constitution explorer developed by Eta Helix. It combines the full Constitution of India (Parts I-XXII, Articles 1-395, Schedules 1-12 as on 1st May, 2026), Indian criminal statutes (BNS/IPC, BNSS/CrPC, BSA/Evidence Act), statutory exceptions, and advocate defence strategies with an AI Advocate search interface, Supabase-backed authentication, and cross-platform Go/Rust native builds for Windows, Linux, Android, and iOS.',
        ];
    }
}

$service = new LawExplorerService();
echo json_encode($service->getAbstract(), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
