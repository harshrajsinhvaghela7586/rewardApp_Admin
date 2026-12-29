"use client";

import {
  ChangeEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Ban,
  CheckCircle2,
  Gift,
  Landmark,
  RefreshCw,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { adminApi, openPrivateFile } from "../../../../lib/api";

const MAX_POLICY_SIZE =
  10 * 1024 * 1024;

type LoadingAction =
  | "status"
  | "page"
  | "upload"
  | "delete"
  | "reward"
  | "bank"
  | "payout"
  | "";

function smsNote(sms: string | undefined, base: string) {
  if (sms === "sent") return `${base} The customer was notified by SMS.`;
  if (sms === "failed") return `${base} The SMS could not be sent (the reward is saved). Check the Activity page.`;
  return base;
}

export default function UserDetail() {
  const params =
    useParams<{ id: string }>();

  const id = params?.id;

  const router = useRouter();

  const [data, setData] =
    useState<any>(null);

  const [notice, setNotice] = useState("");
  const [error, setError] =
    useState("");

  const [action, setAction] =
    useState<LoadingAction>("page");

  const [reward, setReward] = useState("");

  // Full bank details are only fetched when the admin asks (the view is logged) and hidden again after a minute
  const [bankFull, setBankFull] = useState<any>(null);
  const [bankTimer, setBankTimer] = useState<any>(null);

  const load = useCallback(
    async (
      showLoader = true
    ) => {
      if (!id) return;

      try {
        if (showLoader) {
          setAction("page");
        }

        setError("");

        const response =
          await adminApi.user(id);

        setData(response);
      } catch (err: any) {
        setError(
          err?.message ||
          "Unable to load user details."
        );
      } finally {
        if (showLoader) {
          setAction("");
        }
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  /*
   * Upload policy PDF.
   */
  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file || !id) {
      return;
    }

    try {
      setError("");

      /*
       * Validate MIME type.
       */
      if (
        file.type !==
        "application/pdf"
      ) {
        throw new Error(
          "Only PDF files are allowed."
        );
      }

      /*
       * Validate file size.
       */
      if (
        file.size >
        MAX_POLICY_SIZE
      ) {
        throw new Error(
          "Policy PDF must be smaller than 10 MB."
        );
      }

      setAction("upload");

      const up: any = await adminApi.uploadPolicy(
        id,
        file
      );

      setNotice(smsNote(up?.sms, "Policy uploaded."));

      await load(false);
    } catch (err: any) {
      setError(
        err?.message ||
        "Unable to upload policy."
      );
    } finally {
      setAction("");

      /*
       * Allows the same file to be
       * selected again.
       */
      event.target.value = "";
    }
  }

  /*
   * Delete policy.
   */
  async function handleDeletePolicy() {
    if (!id) return;

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this policy?"
      );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setAction("delete");

      await adminApi.deletePolicy(
        id
      );

      await load(false);
    } catch (err: any) {
      setError(
        err?.message ||
        "Unable to delete policy."
      );
    } finally {
      setAction("");
    }
  }

  /*
   * Issue scratch card.
   */
  async function handleIssueReward() {
    if (!id) return;

    const amount = Number(reward);

    if (
      !reward.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError(
        "Please enter a valid reward amount."
      );
      return;
    }

    if (!Number.isInteger(amount)) {
      setError(
        "Reward amount must be a whole number."
      );
      return;
    }

    try {
      setError("");
      setAction("reward");

      const res: any = await adminApi.issue(
        id,
        amount
      );

      setNotice(smsNote(res?.sms, "Reward issued."));

      await load(false);

      setReward("");
    } catch (err: any) {
      setError(
        err?.message ||
        "Unable to issue reward."
      );
    } finally {
      setAction("");
    }
  }

  async function handleShowBank() {
    if (!id) return;
    try {
      setError("");
      setAction("bank");
      const res: any = await adminApi.bank(id);
      setBankFull(res?.bank || { saved: false });
      if (bankTimer) clearTimeout(bankTimer);
      setBankTimer(setTimeout(() => setBankFull(null), 60000));
    } catch (err: any) {
      setError(err?.message || "Unable to load bank details.");
    } finally {
      setAction("");
    }
  }

  function hideBank() {
    if (bankTimer) clearTimeout(bankTimer);
    setBankFull(null);
  }

  async function handlePayout(cardId: string, paid: boolean) {
    try {
      setError("");
      let reference = "";
      if (paid) {
        const answer = window.prompt("Enter the bank transfer reference / UTR number (optional):", "");
        if (answer === null) return;
        reference = answer.trim().slice(0, 60);
      } else if (!window.confirm("Mark this payout as pending again?")) {
        return;
      }
      setAction("payout");
      await adminApi.setPayout(cardId, paid ? "paid" : "pending", reference);
      setNotice(paid ? "Payout marked as paid." : "Payout marked as pending.");
      await load(false);
    } catch (err: any) {
      setError(err?.message || "Unable to update the payout.");
    } finally {
      setAction("");
    }
  }

  if (action === "page" && !data) {
    return (
      <div className="page">
        <div className="loadingBox">
          <span className="loader loaderLarge" />
          <span>
            Loading user details...
          </span>
        </div>
      </div>
    );
  }

  const user =
    data?.user;

  const policy =
    data?.policy;

  const scratchCards =
    data?.scratchCards || [];

  /*
   * If user wasn't returned by backend.
   */
  if (!user && !error) {
    return (
      <div className="page">
        <div className="emptyState">
          User not found.
        </div>
      </div>
    );
  }

  /*
   * Block / unblock the customer. A blocked customer cannot log in or use the app.
   */
  async function handleToggleBlock() {
    if (!id || !data?.user) return;

    const blocking = data.user.status !== "blocked";

    const ok = window.confirm(
      blocking
        ? "Block this user? They will not be able to log in or use the app."
        : "Unblock this user?"
    );

    if (!ok) return;

    try {
      setError("");
      setAction("status" as LoadingAction);

      await adminApi.updateUser(id, {
        status: blocking ? "blocked" : "active",
      });

      await load(false);
    } catch (err: any) {
      setError(err?.message || "Unable to update the user.");
    } finally {
      setAction("");
    }
  }

  /*
   * Delete the customer and all of their data (super admin only; the server checks this too).
   */
  async function handleDeleteUser() {
    if (!id || !data?.user) return;

    const ok = window.confirm(
      "Permanently delete this user, their documents, policy and reward cards? This cannot be undone."
    );

    if (!ok) return;

    try {
      setError("");
      setAction("status" as LoadingAction);

      await adminApi.deleteUser(id);

      router.push("/users");
    } catch (err: any) {
      setError(err?.message || "Unable to delete the user.");
      setAction("");
    }
  }

  async function handleOpenFile(field: string) {
    if (!id) return;

    try {
      setError("");
      await openPrivateFile(id, field);
    } catch (err: any) {
      setError(err?.message || "Unable to open the document.");
    }
  }

  return (
    <div className="page">
      {/* Header */}
      <div className="head userDetailHead">
        <div>
          <Link
            href="/users"
            className="backLink"
          >
            <ArrowLeft size={15} />
            Back to users
          </Link>

          <div className="userTitleRow">
            <div className="userAvatar">
              <UserRound size={21} />
            </div>

            <div>
              <h1 className="title">
                {user?.name ||
                  "User"}
              </h1>

              <p className="sub userMeta">
                {user?.phone ||
                  "No phone"}

                <span>•</span>

                {user?.email ||
                  "No email"}
              </p>
            </div>
          </div>
        </div>

        <div className="actions">
        <button
          type="button"
          className={user?.status === "blocked" ? "btn" : "btn danger"}
          onClick={handleToggleBlock}
          disabled={action !== ""}
        >
          {user?.status === "blocked" ? (
            <CheckCircle2 size={15} />
          ) : (
            <Ban size={15} />
          )}
          <span>
            {user?.status === "blocked" ? "Unblock user" : "Block user"}
          </span>
        </button>

        <button
          type="button"
          className="btn danger"
          onClick={handleDeleteUser}
          disabled={action !== ""}
        >
          <Trash2 size={15} />
          <span>Delete user</span>
        </button>

        <button
          type="button"
          className="btn"
          onClick={() =>
            load()
          }
          disabled={
            action !== ""
          }
        >
          <RefreshCw
            size={15}
            className={
              action === "page"
                ? "spin"
                : ""
            }
          />

          <span>
            {action === "page"
              ? "Refreshing..."
              : "Refresh"}
          </span>
        </button>
        </div>
      </div>

      {notice && (
        <div className="noticeBar" role="status">
          <span>{notice}</span>
          <button type="button" className="searchClear" aria-label="Dismiss" onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          className="error"
          role="alert"
        >
          <div>
            <strong>
              Something went wrong
            </strong>

            <div>{error}</div>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() =>
              load()
            }
          >
            Try Again
          </button>
        </div>
      )}

      {/* Personal + Nominee */}
      <div className="grid2">
        <section className="card">
          <div className="cardhead">
            <div>
              <strong>
                Personal & Vehicle
              </strong>

              <p className="sub">
                Customer account
                information.
              </p>
            </div>
          </div>

          <div className="body details">
            <Detail
              label="Name"
              value={user?.name}
            />

            <Detail
              label="Phone"
              value={user?.phone}
            />

            <Detail
              label="Email"
              value={user?.email}
            />

            <Detail
              label="Date of Birth"
              value={
                user?.dob
                  ? new Date(
                    user.dob
                  ).toLocaleDateString()
                  : "-"
              }
            />

           
            <Detail
              label="Status"
              value={
                <StatusBadge
                  status={
                    user?.status
                  }
                />
              }
            />

            <Detail
              label="Verification"
              value={
                <StatusBadge
                  status={
                    user?.isVerified
                      ? "Verified"
                      : "Not Verified"
                  }
                />
              }
            />

            <Detail
              label="Account Type"
              value={
                user?.isGuest
                  ? "Guest"
                  : "Registered"
              }
            />
          </div>
        </section>

        <section className="card">
          <div className="cardhead">
            <div>
              <strong>
                Nominee
              </strong>

              <p className="sub">
                Registered nominee
                information.
              </p>
            </div>
          </div>

          <div className="body details">
            <Detail
              label="Name"
              value={
                user?.nomineeName
              }
            />

            <Detail
              label="Relationship"
              value={
                user?.nomineeRelationship
              }
            />

            <Detail
              label="Date of Birth"
              value={
                user?.nomineeDob
              }
            />

            <Detail
              label="Mobile"
              value={
                user?.nomineeMobile
              }
            />
          </div>
        </section>
      </div>

      {/* Documents */}
      {/* Documents */}
<section className="card sectionGap">
  <div className="cardhead">
    <div>
      <strong>
        Documents
      </strong>

      <p className="sub">
        Customer verification
        documents.
      </p>
    </div>
  </div>

  <div className="body docs">
    <DocumentRow
      label="RC"
      url={user?.rcFileUrl}
      onOpen={() => handleOpenFile("rc")}
    />

    <DocumentRow
      label="Previous Policy"
      url={
        user?.previousPolicyUrl
      }
      onOpen={() => handleOpenFile("previousPolicy")}
    />

    <DocumentRow
      label="Aadhaar Front"
      url={
        user?.aadhaarFrontUrl
      }
      onOpen={() => handleOpenFile("aadhaarFront")}
    />

    <DocumentRow
      label="Aadhaar Back"
      url={
        user?.aadhaarBackUrl
      }
      onOpen={() => handleOpenFile("aadhaarBack")}
    />

    <DocumentRow
      label="PAN"
      url={user?.panUrl}
      onOpen={() => handleOpenFile("pan")}
    />
  </div>
</section>

      {/* Bank details (cashback payout) */}
      <section className="card sectionGap">
        <div className="cardhead">
          <div>
            <strong>Bank details</strong>
            <p className="sub">Where the cashback is sent. Opening the full details is recorded in the activity log.</p>
          </div>

          {data?.bank?.saved && !bankFull ? (
            <button type="button" className="btn" onClick={handleShowBank} disabled={action !== ""}>
              {action === "bank" ? <span className="loader" /> : <Landmark size={15} />}
              <span>{action === "bank" ? "Loading..." : "Show full details"}</span>
            </button>
          ) : null}
          {bankFull ? (
            <button type="button" className="btn" onClick={hideBank}>
              <span>Hide</span>
            </button>
          ) : null}
        </div>

        <div className="body details">
          {data?.bank?.saved ? (
            <>
              <Detail label="Account holder" value={bankFull?.holderName || data.bank.holderName} />
              <Detail label="Account number" value={bankFull?.accountNumber || `XXXXXX${data.bank.accountLast4}`} />
              <Detail label="IFSC" value={bankFull?.ifsc || data.bank.ifsc} />
              {bankFull ? <Detail label="UPI ID" value={bankFull.upi} /> : null}
            </>
          ) : (
            <div className="empty">
              <Landmark size={25} />
              <strong>No bank details yet</strong>
              <span>The customer has not added a bank account in the app.</span>
            </div>
          )}
        </div>
      </section>

      {/* Policy */}
      <section className="card sectionGap">
        <div className="cardhead">
          <div>
            <strong>
              Policy
            </strong>

            <p className="sub">
              Upload or manage the
              customer's policy.
            </p>
          </div>

          <label
            className={`btn primary ${action === "upload"
                ? "uploadBusy"
                : ""
              }`}
          >
            {action === "upload" ? (
              <span className="loader" />
            ) : (
              <Upload size={15} />
            )}

            <span>
              {action === "upload"
                ? "Uploading..."
                : "Upload PDF"}
            </span>

            <input
              hidden
              type="file"
              accept="application/pdf,.pdf"
              onChange={
                handleUpload
              }
              disabled={
                action !== ""
              }
            />
          </label>
        </div>

        <div className="body">
          {policy ? (
            <div className="policyRow">
              <div className="policyInfo">
                <div className="policyIcon">
                  <FileText
                    size={19}
                  />
                </div>

                <div className="policyText">
                  <strong>
                    {policy.policyFileName ||
                      policy.policyNumber ||
                      "Policy Document"}
                  </strong>

                  <span>
                    {policy.policyNumber ||
                      "No policy number"}
                  </span>
                </div>
              </div>

              <div className="actions">
                {policy.policyFileUrl && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleOpenFile("policy")}
                  >
                    <ExternalLink size={15} />

                    <span>View</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn danger"
                  onClick={
                    handleDeletePolicy
                  }
                  disabled={
                    action !== ""
                  }
                >
                  {action ===
                    "delete" ? (
                    <span className="loader" />
                  ) : (
                    <Trash2
                      size={15}
                    />
                  )}

                  <span>
                    {action ===
                      "delete"
                      ? "Deleting..."
                      : "Delete"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="empty">
              <FileText
                size={25}
              />

              <strong>
                No policy uploaded
              </strong>

              <span>
                Upload a PDF policy
                document to attach it
                to this customer.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Rewards */}
      {/* Rewards */}
      <section className="card sectionGap">
        <div className="cardhead rewardHeader">
          <div>
            <strong>
              Rewards / Scratch Cards
            </strong>

            <p className="sub">
              Issue and track customer
              rewards.
            </p>
          </div>

          <div className="rewardControls">

            <div className="rewardInputWrapper">
              <span className="rewardCurrency">
                ₹
              </span>

              <input
                type="number"
                className="input rewardInput"
                value={reward}
                onChange={(event) =>
                  setReward(event.target.value)
                }
                placeholder="Enter amount"
                min="1"
                step="1"
                disabled={action !== ""}
                aria-label="Reward amount"
              />
            </div>

            <button
              type="button"
              className="btn primary"
              onClick={handleIssueReward}
              disabled={action !== ""}
            >
              {action === "reward" ? (
                <span className="loader" />
              ) : (
                <Gift size={15} />
              )}

              <span>
                {action === "reward"
                  ? "Issuing..."
                  : "Issue Reward"}
              </span>
            </button>

          </div>
        </div>

        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Amount</th>
                <th>Status</th>
                <th>Issued</th>
                <th>Scratched</th>
                <th>Payout</th>
              </tr>
            </thead>

            <tbody>
              {scratchCards.map(
                (card: any) => (
                  <tr
                    key={card._id}
                  >
                    <td>
                      <strong>
                        ₹
                        {Number(
                          card.amount || 0
                        ).toLocaleString()}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`badge ${card.isScratched
                            ? "ok"
                            : "warn"
                          }`}
                      >
                        {card.isScratched
                          ? "Scratched"
                          : "Available"}
                      </span>
                    </td>

                    <td>
                      {card.createdAt
                        ? new Date(
                          card.createdAt
                        ).toLocaleString()
                        : "-"}
                    </td>

                    <td>
                      {card.scratchedAt
                        ? new Date(
                          card.scratchedAt
                        ).toLocaleString()
                        : "-"}
                    </td>

                    <td>
                      <span className={`badge ${card.payout?.status === "paid" ? "ok" : "warn"}`}>
                        {card.payout?.status === "paid" ? "Paid" : "Pending"}
                      </span>
                      {card.payout?.status === "paid" && card.payout?.reference ? (
                        <div className="sub">Ref: {card.payout.reference}</div>
                      ) : null}
                      <div style={{ marginTop: 6 }}>
                        {card.payout?.status === "paid" ? (
                          <button type="button" className="btn" disabled={action !== ""} onClick={() => handlePayout(card._id, false)}>
                            <span>Mark pending</span>
                          </button>
                        ) : (
                          <button type="button" className="btn primary" disabled={action !== ""} onClick={() => handlePayout(card._id, true)}>
                            <span>Mark paid</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              )}

              {!scratchCards.length && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty">
                      <Gift size={24} />

                      <strong>
                        No rewards issued
                      </strong>

                      <span>
                        Issue a reward to
                        see it here.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}


/* =========================================
   DETAIL FIELD
========================================= */

function Detail({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <div className="detail">
      <small>{label}</small>

      <b className="detailValue">
        {value || "-"}
      </b>
    </div>
  );
}


/* =========================================
   STATUS BADGE
========================================= */

function StatusBadge({
  status,
}: {
  status?: string;
}) {
  if (!status) {
    return (
      <span className="badge neutral">
        -
      </span>
    );
  }

  const normalized =
    status.toLowerCase();

  const type =
    normalized === "active" ||
      normalized === "verified"
      ? "ok"
      : normalized ===
        "blocked" ||
        normalized ===
        "expired"
        ? "bad"
        : normalized ===
          "inactive" ||
          normalized ===
          "not verified"
          ? "warn"
          : "neutral";

  return (
    <span
      className={`badge ${type}`}
    >
      {status}
    </span>
  );
}


/* =========================================
   DOCUMENT
========================================= */

function DocumentRow({
  label,
  url,
  onOpen,
}: {
  label: string;
  url?: string;
  onOpen: () => void;
}) {
  return (
    <div className="doc">
      <div className="docInfo">
        <div className="docIcon">
          <FileText size={17} />
        </div>

        <div>
          <b>{label}</b>

          <div className="sub">
            {url
              ? "Document uploaded"
              : "Not uploaded"}
          </div>
        </div>
      </div>

      {url ? (
        <button
          type="button"
          className="btn"
          onClick={onOpen}
        >
          <ExternalLink
            size={15}
          />

          <span>View</span>
        </button>
      ) : (
        <span className="badge neutral">
          Missing
        </span>
      )}
    </div>
  );
}