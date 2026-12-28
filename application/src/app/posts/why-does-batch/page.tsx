'use client'

import {
  EditorialArticle,
  EditorialFigure,
  EditorialHeader,
  EditorialSection,
} from '@/components/editorial'
import DiffuseImage from '@/components/DiffuseImage'
import { M } from '@/components/Math'
import { PostEyebrowWithProvenance } from '@/components/ui/ai-provenance'
import bnInterpImg from '../../../../public/post_images/bn_interp.png'
import archImg from '../../../../public/post_images/why_bn_works-1.png'

import BatchNormMechanicsDemo from './components/BatchNormMechanicsDemo'
import {
  ConvergenceExperiment,
  IcsNoiseExperiment,
  SmoothnessExperiment,
} from './components/ExperimentPanels'

const LINK_CLS =
  'text-neutral-950 underline decoration-black/25 underline-offset-4 hover:decoration-neutral-950 transition-colors'

export default function BatchNormPage() {
  return (
    <EditorialArticle
      showComments
      citation={{
        slug: 'why-does-batch',
        title: 'Why Does Batch Normalization Work?',
        date: '2019-01-15',
        bibtexKey: 'bektursun2019batchnorm',
      }}
    >
      <EditorialHeader
        eyebrow={
          <PostEyebrowWithProvenance ai="why-does-batch">
            January 2019
          </PostEyebrowWithProvenance>
        }
        title="Why Does Batch Normalization Work?"
      />

      {/* Introduction */}
      <EditorialSection id="introduction" title="Introduction">
        <div className="space-y-[1.45rem]">
          <p>
            Batch Normalization is a simple yet extremely effective technique
            that makes learning with neural networks faster and more stable.
            Despite the common adoption, theoretical justification of BatchNorm
            has been vague and shaky. The belief propagating through the ML
            community is that BatchNorm improves optimization by reducing
            internal covariate shift (ICS). As we shall see, ICS has little to
            no effect on optimization. This blog post looks at the explanations
            of why BatchNorm works, mainly agreeing with the conclusions from:{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              How Does Batch Normalization Help Optimization? (No, It Is Not
              About Internal Covariate Shift) [1]
            </a>
            . This work joins the effort of making reproducibility and
            open-source a commonplace in ML by reproducing the results from{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [1]
            </a>{' '}
            live in your browser (thanks to{' '}
            <a
              href="https://www.tensorflow.org/js"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              TensorFlow.js
            </a>
            ). To see the results you will have to train the models from
            scratch, made as easy as clicking a button. Initialization of
            parameters is random, therefore you will see completely different
            results every time you train the models. Source code to the models
            presented here can be found in{' '}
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

      {/* Batch Normalization, Mechanics */}
      <EditorialSection id="mechanics" title="Batch Normalization, Mechanics">
        <div className="space-y-[1.45rem]">
          <p>
            Batch Normalization is applied during training on hidden layers. It
            is similar to the features scaling applied to the input data, but we
            do not divide by the range. The idea is to keep track of the outputs
            of layer activations along each dimension and then subtract the
            accumulated mean and divide by standard deviation for each batch.
            Interactive visualization below explains the process better.
          </p>
        </div>

        <EditorialFigure
          bleed
          caption="Interactive 2D activation batch: click Step 1 to center the data around zero, Step 2 to normalize the variance, and explore the learnable parameters."
        >
          <BatchNormMechanicsDemo />
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            Important thing to note is that traditionally, Batch Normalization
            has learnable parameters. After the steps shown above we learn a
            linear transformation:{' '}
            <M expr="y_i \leftarrow \gamma \hat{x}_i + \beta" /> where{' '}
            <M expr="\gamma, \beta" /> are the learned parameters and{' '}
            <M expr="y_i" /> is the output resulting from the BatchNorm layer.
            So in case BatchNorm is actually not needed, these parameters will
            learn the identity function to undo the Batch Normalization.
            BatchNorm behaves differently during test time. We no longer
            calculate the mean and variances but instead use what we have
            accumulated during training time by using exponential moving
            average.
          </p>
        </div>
      </EditorialSection>

      {/* Does Batch Normalization Work? */}
      <EditorialSection
        id="does-batch-normalization-work"
        title="Does Batch Normalization Work?"
      >
        <div className="space-y-[1.45rem]">
          <p>
            Before we look at the plausible reasons of why BatchNorm works
            let&apos;s convince ourselves that it actually works as well as
            it&apos;s believed to. We will train a CNN with and without
            BatchNorm, on low and high learning rates. The default CNN
            architectures we will be using are shown below. To the left is the
            regular convolutional neural network and to the right is the same
            network with addition of batch normalization after each convolution.
          </p>
        </div>

        <EditorialFigure caption="Architecture used in this post.">
          <div className="max-w-[440px] mx-auto">
            <DiffuseImage
              src={archImg}
              alt="CNN and CNN with BatchNorm architectures used in this post"
              sizes="(max-width: 640px) 100vw, 440px"
              placeholderBg={null}
              className="w-full h-auto"
            />
          </div>
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            We are going to train digit classifier using the good ol&apos;{' '}
            <a
              href="https://yann.lecun.com/exdb/mnist/"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              MNIST dataset
            </a>
            . Below, you can train these two models right in your browser, just
            click <strong>Train</strong>.{' '}
            <em>
              After you start training, please give it a minute or less to
              finish training, otherwise the page might lag.
            </em>
          </p>
        </div>

        <EditorialFigure
          bleed
          caption="Evaluation of the CNN vs CNN with BatchNorm on the test set during training with different learning rates."
        >
          <ConvergenceExperiment />
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            Now the training is complete, hopefully you see that with both
            learning rates, BatchNorm performs better. It&apos;s not unusual for
            the standard CNN without BatchNorm to get lost and diverge with
            higher learning rate, where with BatchNorm it just trains faster.
          </p>
        </div>
      </EditorialSection>

      {/* Internal Covariate Shift */}
      <EditorialSection
        id="internal-covariate-shift"
        title="Internal Covariate Shift"
      >
        <div className="space-y-[1.45rem]">
          <p>
            According to the original BatchNorm paper{' '}
            <a
              href="https://arxiv.org/pdf/1502.03167.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [3]
            </a>
            , the trick works because it remedies the Internal Covariate Shift
            (ICS). ICS refers to the change of distribution of inputs to the
            hidden layers as the parameters of the model change. Concretely,
            shift of the mean, variance, and change in distribution shape.
            Intuitively this explanation feels correct. Let&apos;s say in the
            beginning, activations of the first layer look gaussian centered at
            some point, but as training progresses, entire distribution moves to
            another mean and becomes skewed, potentially this confuses the
            second layer and it takes longer for it to adapt. But as{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [1]
            </a>{' '}
            shows, this reasoning might not be correct. Their results show that
            ICS has little to do with optimization performance, and BatchNorm
            does not have significant effect on ICS.
          </p>
        </div>
      </EditorialSection>

      {/* Error Surface */}
      <EditorialSection id="error-surface" title="Error Surface">
        <div className="space-y-[1.45rem]">
          <p>
            Even before BatchNorm was mainstream, Geoffrey Hinton showed how
            shifting and scaling the inputs can reshape the error surface. As he
            explained in his{' '}
            <a
              href="https://www.youtube.com/watch?v=Xjtu1L7RwVM&list=PLoRl3Ht4JOcdU872GhiYWf6jwrk_SNhz9&index=26"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              Neural Networks Course (Lecture 6.2: A bag of tricks for mini
              batch gradient descent)
            </a>
            , centering data around zero and scaling gives each dimension
            similar curvature and makes the error surface more spherical as
            opposed to high curvature ellipse.
          </p>
        </div>

        <EditorialFigure
          caption={
            <>
              Visualization of the Loss Surface with (top) and without (bottom)
              batch-normalization. Source:{' '}
              <a
                href="https://arxiv.org/pdf/1612.04010v1.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                [2]
              </a>
            </>
          }
        >
          <DiffuseImage
            src={bnInterpImg}
            alt="Visualization of deep network loss surfaces with and without Batch Normalization from D. Jiwoong et al."
            sizes="(max-width: 720px) 100vw, 660px"
            placeholderBg={null}
            className="w-full h-auto"
          />
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            Empirical work done by{' '}
            <a
              href="https://arxiv.org/pdf/1612.04010v1.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              D. Jiwoong et al. [2]
            </a>{' '}
            (figure above) observed sharp unimodal jumps in performance with
            batch normalization, but without batch normalization they reported
            wide bumpy shapes that are not necessarily unimodal. They also
            discovered that without BatchNorm, optimization performance depends
            highly on the weight initialization. Their research suggests that
            BatchNorm makes network much less dependent on the initial state.
          </p>
        </div>
      </EditorialSection>

      {/* Fundamental Analysis */}
      <EditorialSection id="fundamental-analysis" title="Fundamental Analysis">
        <div className="space-y-[1.45rem]">
          <p>
            Authors of{' '}
            <a
              href="https://arxiv.org/pdf/1805.11604.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLS}
            >
              [1]
            </a>{' '}
            offer their fundamental analysis of BatchNorm&apos;s effect on
            optimization. They provide both empirical evidence and theoretical
            proof that{' '}
            <em>
              BatchNorm helps optimization by making optimization landscape
              smoother
            </em>{' '}
            rather than reducing ICS. As we shall see, results suggest ICS might
            even have no role in optimization process. They formalize their
            argument by showing that BatchNorm improves Lipschitzness of both
            the loss and the gradients. Function <M expr="f" /> is known to be{' '}
            <M expr="L" />
            -Lipschitz if{' '}
            <M expr="\|f(x_1) - f(x_2)\| \le L\|x_1 - x_2\|" />. Lipschitzness
            of the gradient is defined by <M expr="\beta" />
            -smoothness, and <M expr="f" /> is <M expr="\beta" />
            -smooth if the function gradients are <M expr="\beta" />
            -Lipschitz:{' '}
            <M expr="\|\nabla f(x_1) - \nabla f(x_2)\| \le \beta \|x_1 - x_2\|" />{' '}
            where <M expr="x_1" /> and <M expr="x_2" /> are inputs. They as well
            show that batch norm is not the only way of normalizing the
            activations to smoothen the loss landscape. They show that their{' '}
            <M expr="\ell_1" />, <M expr="\ell_2" />, <M expr="\ell_{\max}" />{' '}
            normalization methods provide similar benefits, although they can
            introduce higher ICS. To see these normalization results and the
            mathematical proofs please refer to the paper. I personally believe
            this type of fundamental research is very important not only for
            understanding but also for cultivating ML research culture which
            builds on first principles.
          </p>

          <p>
            We are now going to see that BatchNorm has no significant effect on
            ICS, and that ICS neither hurts or improves optimization. We will be
            training three different models: Regular CNN, CNN with BatchNorm,
            and CNN with BatchNorm injected with noise (right after BatchNorm).
            The noise is sampled from a non-zero mean and non-unit variance
            distribution, and such noise introduces chaotic covariate shifts,
            yet the model still performs better than regular CNN. When ready, go
            ahead and smash dat train button.
          </p>
        </div>

        <EditorialFigure
          bleed
          caption="Evaluation of the models on train set (top) and change of activation moments (mean & variance) between successive steps (bottom)."
        >
          <IcsNoiseExperiment />
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            After training you should see that BatchNorm with or without noise
            performs better than regular CNN. Also, in the bottom two charts you
            should see in case of the BatchNorm with noise, moments (mean &amp;
            variance) of the activations fluctuate like crazy. So we are
            intentionally introducing ICS, yet the model still performs better.
            This supports the argument put forward by the authors.
          </p>

          <p>
            We are going to train CNN vs CNN + Batch Norm for the last time to
            look at the smoothness effect that BatchNorm introduces. Left chart
            shows how loss changes between each training step, and the right
            chart shows &ldquo;effective&rdquo; <M expr="\beta" /> smoothness
            observed while interpolating in the direction of the gradient. The
            &ldquo;effective&rdquo; <M expr="\beta" /> refers to the fact that
            we can&apos;t achieve global <M expr="\beta" /> smoothness due to
            the non-linearities, but we can approximate local
            &ldquo;effective&rdquo; <M expr="\beta" /> smoothness. Lower and
            less fluctuating values indicate smoothness.
          </p>
        </div>

        <EditorialFigure
          bleed
          caption={
            <>
              Loss change between successive steps (left) and
              &ldquo;effective&rdquo; <M expr="\beta" />
              -smoothness (right).
            </>
          }
        >
          <SmoothnessExperiment />
        </EditorialFigure>

        <div className="space-y-[1.45rem]">
          <p>
            The local <M expr="\beta" />
            -smoothness above is computed as follows: we pick some range{' '}
            <M expr="a" />, and every training step <M expr="t" /> we travel in
            that range and calculate:
          </p>

          <M
            expr="\max_{a} \frac{\left\| \nabla f(x_t) - \nabla f\!\left(x_t - a\,\nabla f(x_t)\right) \right\|}{\left\| a\,\nabla f(x_t) \right\|}"
            block
          />

          <p>
            where <M expr="\nabla f" /> is the gradient of the loss with respect
            to <M expr="x_t" /> (activation of convolution/BatchNorm layer).
          </p>
        </div>
      </EditorialSection>

      {/* References */}
      <EditorialSection id="references" title="References">
        <ol className="space-y-3 text-[14.5px] leading-[1.6] text-[#575652]">
          <li className="grid grid-cols-[26px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#676767] pt-0.5">[1]</span>
            <span>
              Shibani Santurkar, Dimitris Tsipras, Andrew Ilyas, and Aleksander
              Madry.{' '}
              <a
                href="https://arxiv.org/pdf/1805.11604.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                How Does Batch Normalization Help Optimization? (No, It Is Not
                About Internal Covariate Shift)
              </a>
              . <em>arXiv:1805.11604</em>, June 2018.
            </span>
          </li>
          <li className="grid grid-cols-[26px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#676767] pt-0.5">[2]</span>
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
          <li className="grid grid-cols-[26px_1fr] gap-2">
            <span className="font-mono text-[12px] text-[#676767] pt-0.5">[3]</span>
            <span>
              Sergey Ioffe and Christian Szegedy.{' '}
              <a
                href="https://arxiv.org/pdf/1502.03167.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLS}
              >
                Batch Normalization: Accelerating Deep Network Training by
                Reducing Internal Covariate Shift
              </a>
              . <em>arXiv:1502.03167</em>, March 2015.
            </span>
          </li>
        </ol>
      </EditorialSection>
    </EditorialArticle>
  )
}
