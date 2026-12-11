<?php
declare(strict_types=1);

namespace OT\Core;

use RuntimeException;

/**
 * An expected API error. The router converts it to a JSON response.
 */
final class ApiException extends RuntimeException
{
    private int $status;
    private string $errorCode;
    /** @var array<string,mixed> */
    private array $extra;

    /**
     * @param array<string,mixed> $extra
     */
    public function __construct(string $errorCode, string $message, int $status = 400, array $extra = [])
    {
        parent::__construct($message);
        $this->errorCode = $errorCode;
        $this->status = $status;
        $this->extra = $extra;
    }

    public function status(): int
    {
        return $this->status;
    }

    public function errorCode(): string
    {
        return $this->errorCode;
    }

    /** @return array<string,mixed> */
    public function extra(): array
    {
        return $this->extra;
    }
}
