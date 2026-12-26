'use client'

import {
  EditorialArticle,
  EditorialCallout,
  EditorialFigure,
  EditorialFrame,
  EditorialHeader,
  EditorialSection,
} from '@/components/editorial'
import DiffuseImage from '@/components/DiffuseImage'
import { PostEyebrowWithProvenance } from '@/components/ui/ai-provenance'
import bnInterpImg from '../../../../public/post_images/bn_interp.png'

import ArchitectureDiagram from './components/ArchitectureDiagram'
import BatchNormMechanicsDemo from './components/BatchNormMechanicsDemo'
import {
  ConvergenceExperiment,
  IcsNoiseExperiment,
  SmoothnessExperiment,
} from './components/ExperimentPanels'
import { M } from './components/Math'

const LINK_CLS =
  'font-medium text-[#0A0A09] underline decoration-black/25 underline-offset-4 hover:decoration-[#0A0A09] transition-colors'

const P_CLS = 'max-w-[660px] text-[16px] leading-[1.7] tracking-[-0.004em] text-[#2E2E2B]'

export default function BatchNormPage() {
  return (
    <EditorialArticle backHref="/projects" backLabel="Projects" showComments>
      <EditorialHeader
        eyebrow={
          <PostEyebrowWithProvenance ai="why-does-batch">
            January 2019 · Interactive Essay
          </PostEyebrowWithProvenance>
        }
        title="Why Does Batch Normalization Work?"
        deck="Reproducing Santurkar et al. live in the browser with TensorFlow.js — testing why BatchNorm accelerates training, why internal covariate shift isn’t the reason, and how it smooths the optimization landscape."
      />

      {/* 01 — Introduction */}
      <EditorialSection number="01" eyebrow="introduction" title="Beyond the conventional story">
        <div className="mt-5 space-y-4">
          <p className={P_CLS}>
            Batch Normalization is a simple yet extremely effective technique that makes
            learning with neural networks faster and more stable. Despite its widespread
            adoption, the theoretical justification of BatchNorm has been vague and shaky.
            The belief propagating through the ML community is that BatchNorm improves
            optimization by reducing internal covariate shift (ICS). As we shall see, ICS
            has little to no effect on optimization.
          </p>
          <p className={P_CLS}>
            This post examines the explanations of why BatchNorm works, mainly agreeing
            with the conclusions from{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              How Does Batch Normalization Help Optimization? (No, It Is Not About Internal
              Covariate Shift) [1]
            </a>
            . It joins the effort to make reproducibility and open source commonplace in
            ML by reproducing the results from{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [1]
            </a>{' '}
            live in your browser using{' '}
            <a
              href="https://www.tensorflow.org/js"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              TensorFlow.js
            </a>
            . To see the results you will train the models from scratch, made as easy as
            clicking a button. Parameter initialization is random, so you will observe
            slightly different trajectories every time you train. The original source code
            lives in{' '}
            <a
              href="https://github.com/abaybektursun/why-batchNorm-works"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              this GitHub repo
            </a>
            .
          </p>
        </div>
      </EditorialSection>

      {/* 02 — Mechanics */}
      <EditorialSection
        number="02"
        eyebrow="mechanics"
        title="Batch Normalization, step by step"
      >
        <div className="mt-5 space-y-4">
          <p className={P_CLS}>
            Batch Normalization is applied during training on hidden layers. It is similar
            to feature scaling applied to the input data, except we do not divide by the
            range. The idea is to track layer activations along each dimension and then
            subtract the mini-batch mean and divide by the standard deviation for each
            batch. The interactive visualization below walks through both steps.
          </p>
        </div>

        <EditorialFigure
          number="fig. 01"
          bleed
          caption="Interactive 2D activation batch: click Step 1 to center the cloud around the origin, Step 2 to rescale both dimensions to unit variance, and then explore the learnable affine parameters γ and β."
        >
          <BatchNormMechanicsDemo />
        </EditorialFigure>

        <div className="mt-6 space-y-4">
          <p className={P_CLS}>
            One important detail is that Batch Normalization includes learnable
            parameters. After centering and normalizing, the layer applies an affine
            transformation:
          </p>

          <div className="max-w-[660px]">
            <M expr="y_i \leftarrow \gamma \hat{x}_i + \beta" block />
          </div>

          <p className={P_CLS}>
            Here <M expr="\gamma" /> and <M expr="\beta" /> are learned parameters and{' '}
            <M expr="y_i" /> is the output of the BatchNorm layer. If normalization is
            unhelpful for a given layer, the network can learn the identity mapping and
            undo it. BatchNorm also behaves differently at test time: rather than
            computing batch statistics on the fly, it uses the running mean and variance
            accumulated during training via an exponential moving average.
          </p>
        </div>
      </EditorialSection>

      {/* 03 — Does Batch Normalization Work? */}
      <EditorialSection
        number="03"
        eyebrow="empirical check"
        title="Does Batch Normalization work?"
      >
        <div className="mt-5 space-y-4">
          <p className={P_CLS}>
            Before examining why BatchNorm works, let’s convince ourselves that it really
            works as well as advertised. We will train a convolutional neural network with
            and without BatchNorm at both a low and a high learning rate. The two
            architectures are shown below: on the left is a regular CNN, and on the right
            is the exact same network with BatchNorm inserted after each convolutional
            block.
          </p>
        </div>

        <EditorialFigure
          number="fig. 02"
          bleed
          caption="Model architectures trained in the live browser experiments below: a 2-block baseline CNN (left) vs. the identical network with channel-wise BatchNorm after each max-pool layer (right)."
        >
          <ArchitectureDiagram />
        </EditorialFigure>

        <div className="mt-6 space-y-4">
          <p className={P_CLS}>
            We train a digit classifier on the classic{' '}
            <a
              href="https://yann.lecun.com/exdb/mnist/"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              MNIST dataset
            </a>
            . Click <strong>Train in browser</strong> below to run all four trainings live
            on your device (MNIST downloads once and stays cached for the remaining
            experiments).
          </p>
        </div>

        <EditorialFigure
          number="fig. 03"
          bleed
          caption="Evaluation of Regular CNN vs. CNN + BatchNorm on held-out MNIST test digits during SGD training at low (0.1) and high (0.5) learning rates."
        >
          <ConvergenceExperiment />
        </EditorialFigure>

        <p className={P_CLS}>
          Once training completes, you should see BatchNorm outperforming the baseline at
          both learning rates. It is common for the standard CNN without BatchNorm to
          stall or diverge at the higher learning rate, whereas with BatchNorm it simply
          trains faster.
        </p>
      </EditorialSection>

      {/* 04 — Internal Covariate Shift & Error Surface */}
      <EditorialSection
        number="04"
        eyebrow="the hypothesis"
        title="Internal covariate shift and the error surface"
      >
        <div className="mt-5 space-y-4">
          <p className={P_CLS}>
            According to the original BatchNorm paper{' '}
            <a
              href="https://arxiv.org/pdf/1502.03167.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [3]
            </a>
            , the technique works because it remedies Internal Covariate Shift (ICS) —
            the change in the distribution of hidden-layer inputs as earlier weights
            update during training. Concretely, the mean shifts, the variance changes, and
            the distribution shape drifts. Intuitively this sounds compelling: if the
            first layer’s activations start roughly Gaussian around one center and then
            drift and skew as training proceeds, the second layer must continuously adapt.
            Yet as{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              Santurkar et al. [1]
            </a>{' '}
            demonstrate, ICS has little to do with optimization performance, and BatchNorm
            does not even reliably reduce it.
          </p>

          <p className={P_CLS}>
            Even before BatchNorm became mainstream, Geoffrey Hinton showed how shifting
            and scaling inputs reshapes the error surface. As he explained in his{' '}
            <a
              href="https://www.youtube.com/watch?v=Xjtu1L7RwVM&list=PLoRl3Ht4JOcdU872GhiYWf6jwrk_SNhz9&index=26"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              Neural Networks Course (Lecture 6.2 — A bag of tricks for mini-batch
              gradient descent)
            </a>
            , centering data around zero and normalizing scale gives each dimension
            similar curvature, turning an elongated, high-curvature elliptical ravine into
            a far more spherical basin.
          </p>
        </div>

        <EditorialFigure
          number="fig. 04"
          bleed
          caption={
            <>
              Visualization of deep network loss surfaces without (top) and with (bottom)
              Batch Normalization across optimizers. Source:{' '}
              <a
                href="https://arxiv.org/pdf/1612.04010v1.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                D. Jiwoong et al. [2]
              </a>
              .
            </>
          }
        >
          <EditorialFrame className="bg-white p-2 sm:p-3">
            <DiffuseImage
              src={bnInterpImg}
              alt="Visualization of deep network loss surfaces with and without Batch Normalization from D. Jiwoong et al."
              sizes="(max-width: 960px) 100vw, 896px"
              className="w-full h-auto rounded-xl"
            />
          </EditorialFrame>
        </EditorialFigure>

        <p className={P_CLS}>
          Empirical work by{' '}
          <a
            href="https://arxiv.org/pdf/1612.04010v1.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLS}
          >
            D. Jiwoong et al. [2]
          </a>{' '}
          (figure above) observed clean, unimodal transitions with Batch Normalization,
          whereas without BatchNorm they reported wide, bumpy surfaces that are not
          necessarily unimodal. They also found that without BatchNorm, optimization
          depends heavily on weight initialization — BatchNorm makes the network much less
          sensitive to its starting state.
        </p>
      </EditorialSection>

      {/* 05 — Fundamental Analysis */}
      <EditorialSection
        number="05"
        eyebrow="fundamental analysis"
        title="Lipschitzness and a smoother optimization landscape"
      >
        <div className="mt-5 space-y-4">
          <p className={P_CLS}>
            The authors of{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [1]
            </a>{' '}
            provide both empirical evidence and theoretical proof that the primary
            mechanism is geometric rather than distributional:
          </p>

          <EditorialCallout>
            BatchNorm helps optimization by making the loss landscape significantly
            smoother — improving the Lipschitzness of both the loss and its gradients —
            rather than by reducing internal covariate shift.
          </EditorialCallout>

          <p className={P_CLS}>
            Formally, a function <M expr="f" /> is <M expr="L" />-Lipschitz if{' '}
            <M expr="\|f(x_1) - f(x_2)\| \le L\|x_1 - x_2\|" />, and Lipschitzness of its
            gradients is captured by <M expr="\beta" />-smoothness: <M expr="f" /> is{' '}
            <M expr="\beta" />-smooth if{' '}
            <M expr="\|\nabla f(x_1) - \nabla f(x_2)\| \le \beta \|x_1 - x_2\|" /> for
            inputs <M expr="x_1, x_2" />. They further show that BatchNorm is not unique in
            this regard: their <M expr="\ell_1" />, <M expr="\ell_2" />, and{' '}
            <M expr="\ell_{\max}" /> activation normalizations yield similar smoothing
            benefits even when they introduce higher ICS. Fundamental research like this
            matters not only for understanding, but for cultivating an ML culture built on
            first principles.
          </p>

          <p className={P_CLS}>
            Let’s test the ICS claim directly. We will train three models at the same
            learning rate (<M expr="\eta = 0.15" />): a <strong>Regular CNN</strong>, a{' '}
            <strong>CNN + BatchNorm</strong>, and a{' '}
            <strong>CNN + BatchNorm + Noise</strong> model where random noise from a
            non-zero-mean, non-unit-variance distribution is injected immediately after
            each BatchNorm layer at every step. That noise creates severe, chaotic
            covariate shift — yet the model still outperforms the regular CNN.
          </p>
        </div>

        <EditorialFigure
          number="fig. 05"
          bleed
          caption="Training loss and accuracy (top) alongside step-to-step shifts in Layer 2 activation mean and variance (bottom). Deliberately injecting chaotic ICS into BatchNorm barely hurts convergence."
        >
          <IcsNoiseExperiment />
        </EditorialFigure>

        <div className="mt-6 space-y-4">
          <p className={P_CLS}>
            After training, you should see BatchNorm with or without noise outperforming
            the regular CNN. Meanwhile, in the bottom two charts, the activation moments
            (mean and variance) of the noisy BatchNorm model fluctuate wildly from step to
            step. Even when we intentionally inject massive ICS, the network trains better
            — directly supporting the authors’ conclusion.
          </p>

          <p className={P_CLS}>
            Finally, let’s train Regular CNN vs. CNN + BatchNorm one last time to measure
            landscape smoothness directly. The left chart tracks how sharply the loss
            jumps between consecutive steps, and the right chart tracks local “effective”{' '}
            <M expr="\beta" />-smoothness measured while stepping in the direction of the
            gradient. Because deep networks are non-linear, global{' '}
            <M expr="\beta" />-smoothness does not hold everywhere, so we probe local
            effective <M expr="\beta" />-smoothness around each iterate. Lower, steadier
            values indicate a smoother, more predictable gradient field.
          </p>
        </div>

        <EditorialFigure
          number="fig. 06"
          bleed
          caption="Step-to-step loss variation (left) and local effective β-smoothness along the Layer 1 activation gradient direction (right)."
        >
          <SmoothnessExperiment />
        </EditorialFigure>

        <div className="mt-6 space-y-4">
          <p className={P_CLS}>
            The local effective <M expr="\beta" />-smoothness above is computed by
            choosing a range of step sizes <M expr="a \in [0.05, 0.35]" /> and, at every
            training step <M expr="t" />, evaluating:
          </p>

          <div className="max-w-[660px]">
            <M
              expr="\hat{\beta}_{\text{eff}}(t) = \max_{a} \frac{\left\| \nabla f(x_t) - \nabla f\!\left(x_t - a\,\nabla f(x_t)\right) \right\|_2}{\left\| a\,\nabla f(x_t) \right\|_2}"
              block
            />
          </div>

          <p className={P_CLS}>
            where <M expr="\nabla f" /> is the gradient of the loss with respect to{' '}
            <M expr="x_t" />, the output activations of the first convolution / BatchNorm
            block.
          </p>
        </div>
      </EditorialSection>

      {/* 06 — References */}
      <EditorialSection number="06" eyebrow="references" title="Papers cited">
        <ol className="mt-5 max-w-[660px] space-y-3 text-[14.5px] leading-[1.65] text-[#575652]">
          <li className="grid grid-cols-[28px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#666560] pt-0.5">[1]</span>
            <span>
              Shibani Santurkar, Dimitris Tsipras, Andrew Ilyas, and Aleksander Madry.{' '}
              <a
                href="https://arxiv.org/pdf/1805.11604.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                How Does Batch Normalization Help Optimization? (No, It Is Not About
                Internal Covariate Shift)
              </a>
              . <em>arXiv:1805.11604</em>, June 2018.
            </span>
          </li>
          <li className="grid grid-cols-[28px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#666560] pt-0.5">[2]</span>
            <span>
              Daniel Jiwoong Im, Michael Tao, and Kristin Branson.{' '}
              <a
                href="https://arxiv.org/pdf/1612.04010v1.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                An Empirical Analysis of Deep Network Loss Surfaces
              </a>
              . <em>arXiv:1612.04010</em>, December 2016.
            </span>
          </li>
          <li className="grid grid-cols-[28px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#666560] pt-0.5">[3]</span>
            <span>
              Sergey Ioffe and Christian Szegedy.{' '}
              <a
                href="https://arxiv.org/pdf/1502.03167.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                Batch Normalization: Accelerating Deep Network Training by Reducing
                Internal Covariate Shift
              </a>
              . <em>arXiv:1502.03167</em>, March 2015.
            </span>
          </li>
        </ol>
      </EditorialSection>
    </EditorialArticle>
  )
}
