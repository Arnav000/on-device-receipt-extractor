# On-device document extractor: build plan

@arnav

A web page that turns a scanned document into structured data using a model running inside the reader’s own browser, with nothing uploaded, and publishes how accurate it is at each rate of human review.

## What you’re building

One web page. Someone drops a scanned document on it and gets back a typed record: every field named, every field carrying a confidence, and nothing sent anywhere. The model runs inside their own browser, which anyone can check by opening the network tab while it works.

The project exists to produce one curve: field-level accuracy against the share of documents sent for human review. At no review you get one accuracy, at a fifth of documents reviewed you get a higher one, and the shape between those points is the finding. A cloud model measured the same way sits beside it as the baseline.

That curve is the difference between this and a demo. A reviewer who opens the repository should find the labelled set, the script that produced the curve, the curve itself committed as a file, and three documents where the system is wrong, quoted in full.

## The first hour

1. Check Chrome’s version. The Prompt API is stable on the open web from Chrome 148, so an older build needs updating before anything else works.
2. Open the console on any page and call the availability check, `LanguageModel.availability()`. That runs fine from the console. If it answers that the model has to download first, start the download with `LanguageModel.create()` and let it run while you do step 3. `create()` is what starts the download, and Chrome asks for a user gesture first, so pasting it into the console won't work: put it behind a button on a scratch page and click that.
3. Write a JSON schema with five fields for one document type. Five is deliberate: enough to be a real record, few enough that you can hand-label a set this week.
4. Pass one photographed document in as image input with that schema as `responseConstraint`, and print whatever comes back, valid or not.
5. If Chrome turns you away, install transformers.js and run a small vision model on WebGPU instead. Chrome wants a desktop machine with 22 GB of free disk and either a GPU with more than 4 GB of video memory or 16 GB of RAM and four CPU cores, and a good share of your visitors will fail the same gate, so the WebGPU path is the main road rather than the fallback.

The target for this first session is one document coming back as valid JSON. Stop there.

## The documents and the data

Pick one document type and keep it for the whole project, because changing it later throws away every label you made.

Two rules decide the choice. The evaluation set has to be publishable, so your own payslips, bank statements and medical results are out however convenient they are. And the documents have to be genuinely messy: skewed scans, stamps, a handwritten correction in the margin, three layouts for the same form. Clean data has had all the interesting decisions made for you already.

That points at the public scanned-document corpora. The obvious candidates are SROIE and CORD for receipts, FUNSD and XFUND for noisy forms, and DocILE for invoices. Some research corpora forbid redistribution, so read the licence before you build on one: it decides whether you can publish your own labels beside it.

If you would rather the work feed LabLink later, Indian lab reports are the type to pick, since both projects then share one schema.

Then label by hand. Thirty to fifty documents is enough to start, and the labelling rule goes in a file beside them: what counts as the total when there are two, what to do with a field that is cut off, when a date is ambiguous. Written down, that rule is what lets someone else reproduce your number. Unwritten, your accuracy figure means nothing.

## How it works

The page renders the document to an image, hands it to the model with the schema attached so that the output has to parse, and repairs or re-asks when it does not. Then it checks the record against itself: do the line items sum to the total, does the date fall inside the stated period, is a field missing rather than wrong. It also samples the model more than once and compares the answers, because disagreement between samples is the cheapest confidence signal you have.

*Diagram: The confidence gate decides what a person has to look at (extraction pipeline · 6 steps, 1 gate)*

A field the system is unsure about goes to a person, and everything else comes out as a typed record.

The gate in the middle is the project. Set it loose and the output is fast and wrong; set it tight and a person ends up reading every document. Where you set it comes out of the curve in the next section, not out of a guess.

## How you measure it

The headline is one curve. At each confidence threshold you record two numbers: the share of documents the system handed to a person, and the field-level accuracy of everything it kept. Sweep the threshold from loose to tight and the frontier draws itself.

Three things have to sit beside that curve, or it means nothing.

- **A baseline that could have won.** The same documents through a cloud model, same schema, same checks. If the browser model loses badly, say so and publish it, because that is a real finding about on-device AI.
- **Calibration.** Bucket the predicted confidences and plot each bucket against the accuracy actually observed in it, then report the expected calibration error. A confidence that does not track accuracy cannot be used as a gate, and you want to know that in week three rather than week ten.
- **Three failure cases, quoted whole.** The document, the field, what the model said, what it should have said.

Commit the harness and its output. One command on the repository should reproduce the curve, the curve itself belongs in the repository as a file rather than a screenshot in the readme, and a continuous-integration run should fail if accuracy at your chosen threshold slips.

## Phase two: your own small model

Once the curve exists, the interesting move is to stop using a general model at all. Generate synthetic documents in your schema, add your hand-labelled set, fine-tune a sub-1B model on Kaggle with QLoRA, quantise it to int8 ONNX and ship it through transformers.js so it runs in the same browser as before.

Then run the identical evaluation and put both curves on one chart. A model you trained yourself beating a general 2B model on your schema, at a fraction of the download, is the sentence that earns an interview.

Three things to know before you start that training run. Kaggle’s T4s have no bf16 and no FlashAttention 2, so you stay on fp16 with a loss scaler and should expect NaN losses if you copy a recipe written for newer cards. Two T4s are not 32 GB, because the model is copied onto each card, so it has to fit on one. And checkpoint to the Hugging Face Hub rather than local disk, because the session clock ends runs sooner than you expect and Kaggle’s working storage is about 20 GB.

## The build, week by week

Your other commitments come first in any week they collide.

| When | What ships |
| --- | --- |
| First session | One document returning valid JSON against your schema |
| Week 0 | The document type chosen, its licence checked, 30 documents labelled |
| Week 1 | The harness runs end to end and prints a first accuracy number, no gate yet |
| Week 2 | Cross-field checks and agreement across samples, giving a first confidence score |
| Week 3 | Calibration plot and calibration error, the threshold chosen from data |
| Week 4 | The cloud baseline measured identically, both curves on one chart |
| Week 5 | The page itself: drag and drop, per-field confidence, a review queue |
| Week 6 | Deployed, with the WebGPU path working and a compatibility note for visitors |
| Week 7 | Write-up, three failure cases, the labelled set and harness published |
| Weeks 8 to 10 | Synthetic data, the QLoRA run, quantised and shipped |
| Weeks 11 and 12 | The second curve, the comparison chart, the final write-up |

If something has to give, give up phase two and keep the curve. The first seven weeks are the whole claim; the distilled model makes it stronger but a project that stops at week seven is still finished.

## Risks, and what only you can do

Four things could sink this, in the order they would reach you.

- **The confidence might not be calibrated.** If predicted confidence does not track observed accuracy, the gate is decoration and the curve says nothing. Test that in week three. If it fails, fall back to agreement across samples and across two renderings of the same page, which is cruder but usually moves the right way.
- **Chrome’s hardware gate.** Desktop only, 22 GB of free disk, and either more than 4 GB of video memory or 16 GB of RAM with four cores. Some of the people you most want looking at this will fail it, which is the real reason the WebGPU path is the main road.
- **Corpus licences.** Some research corpora forbid redistribution. Labelling first and reading the licence later could leave you unable to publish the set your number rests on.
- **Scope.** Five document types, each half-finished, is how this project usually dies. One type with a published curve beats five demos.

Three steps are yours alone: choose the document type and read its licence, hand-label the documents and write down the rule you labelled by, and decide whether the review queue will ever hold a real person’s document, because that changes what you are allowed to publish.

## Sources

The figures in this plan come from these pages. Versions, hardware requirements and quotas change, so check the figure here before you rely on it.

- [Chrome built-in AI APIs](https://developer.chrome.com/docs/ai/built-in-apis), for which APIs are stable and from which version
- [Prompt API](https://developer.chrome.com/docs/ai/prompt-api), for image input, schema-constrained output and context limits
- [Get started with built-in AI](https://developer.chrome.com/docs/ai/get-started), for the hardware requirements
- [transformers.js](https://github.com/huggingface/transformers.js), the WebGPU runtime for the fallback path
- [Qwen3-VL technical report](https://arxiv.org/abs/2511.21631), the small vision model that path would run
- [ExtractBench](https://arxiv.org/html/2602.12247) and [LLMStructBench](https://arxiv.org/html/2602.14743v1), the existing structured-extraction benchmarks, worth borrowing task design from rather than reinventing
- [What actually matters in parameter-efficient fine-tuning under a consumer-GPU budget](https://arxiv.org/abs/2612.11733), for which fine-tuning choices matter most on a small GPU
- [Kaggle notebooks documentation](https://www.kaggle.com/docs/notebooks), for the T4 GPUs and the 20 GB of working storage
- [FlashAttention](https://github.com/Dao-AILab/flash-attention), for the GPU generations FlashAttention 2 supports, which leave out the T4
