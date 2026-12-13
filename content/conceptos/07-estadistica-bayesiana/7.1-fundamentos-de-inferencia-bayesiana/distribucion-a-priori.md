---
id: distribucion-a-priori
titulo: Distribución a priori
titulo_en: Prior distribution
alias:
  - prior
  - distribución previa
  - creencia inicial
modulo: 7
submodulo: '7.1'
orden: 2
nivel: intermedio
prerrequisitos:
  - paradigma-bayesiano-vs-frecuentista
  - distribucion-beta
etiquetas:
  - inferencia bayesiana
  - prior
  - incertidumbre
  - información previa
resumen: >
  Distribución que describe la incertidumbre sobre un parámetro antes de ver los datos. Se combina con la
  verosimilitud para producir la distribución posterior.
formula: 'p(\theta)'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: prior
    modelo: beta-binomial
    a: 2
    b: 38
    exitos: 3
    ensayos: 50
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: degroot
publicado: true
---

## Intuición

Una planta de inyección de plástico quiere estimar la fracción de piezas defectuosas de un molde nuevo. Antes de inspeccionar una sola pieza, el equipo ya sabe algo: los moldes de ese tipo suelen producir alrededor de 5 % de defectos, rara vez más de 10 % y casi nunca más de 15 %.

La distribución a priori es la forma de escribir ese conocimiento como una distribución de probabilidad sobre la fracción de defectos. Asigna mucha probabilidad a valores cercanos a 0.05 y poca a valores grandes. No es una predicción de cuántas piezas saldrán defectuosas, sino una descripción de qué valores del parámetro parecen plausibles y cuánto.

Cuando llegan los datos, el prior no se descarta: se combina con ellos. Si los datos son pocos, el prior pesa mucho; si son abundantes, los datos dominan. Un prior amplio expresa poca información, uno estrecho expresa mucha, y un prior que asigna probabilidad cero a un valor lo excluye para siempre, sin importar lo que digan los datos.

## Definición

:::definicion[Distribución a priori]
En un modelo $p(x \mid \theta)$ con parámetro $\theta \in \Theta$, la distribución a priori es una distribución de probabilidad $p(\theta)$ sobre el espacio de parámetros $\Theta$ que se fija antes de observar los datos $x$. Si es propia, cumple $p(\theta) \ge 0$ y $\int_\Theta p(\theta)\,d\theta = 1$.
:::

El prior entra en la posterior multiplicando a la verosimilitud:
$$
p(\theta \mid x) \propto p(x \mid \theta)\,p(\theta).
$$
En particular, si $p(\theta_0) = 0$ en una región, la posterior también vale cero ahí.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro desconocido; $\Theta$: conjunto de sus valores posibles.
- $p(\theta)$: densidad (o masa) a priori; $p(\theta \mid x)$: distribución posterior.
- $p(x \mid \theta)$: verosimilitud de los datos $x$.
- $\propto$: "proporcional a", igualdad salvo una constante que no depende de $\theta$.
:::

Para una probabilidad $p \in (0, 1)$, la familia usual es $\operatorname{Beta}(a, b)$, con media $a/(a + b)$. La suma $a + b$ actúa como un "tamaño de muestra previo": el prior equivale aproximadamente a haber visto $a$ éxitos y $b$ fracasos.

## Cómo usar la visualización

La vista dibuja la densidad a priori beta y, al activar los datos, la posterior que resulta. Los controles son $a$ y $b$ del prior, el número de piezas inspeccionadas y el de defectuosas. Las lecturas muestran la media a priori, su desviación estándar y la probabilidad a priori de superar un umbral.

Experimentos sugeridos:

1. Mantén la media en 0.05 y multiplica $a$ y $b$ por 4: observa que el prior se estrecha y que la posterior se mueve menos al agregar datos.
2. Cambia a prior uniforme ($a = b = 1$) con 3 defectuosas de 50 y compara la posterior con la del prior informativo.
3. Aumenta las piezas inspeccionadas a 500 con la misma proporción y observa que las posteriores de priors distintos casi coinciden.

## Ejemplo

El prior del equipo es $p \sim \operatorname{Beta}(2, 38)$:

- Media a priori: $2/40 = 0.05$.
- Desviación estándar a priori: $\sqrt{ab/((a+b)^2(a+b+1))} = \sqrt{76/(1600 \times 41)} = 0.034$.
- Intervalo central a priori del 95 %: $[0.006,\ 0.135]$.
- $P(p < 0.10) = 0.912$.

Se inspeccionan 50 piezas y 3 son defectuosas. La posterior es $\operatorname{Beta}(2 + 3,\ 38 + 47) = \operatorname{Beta}(5, 85)$, con media $5/90 = 0.056$ e intervalo creíble al 95 % de $[0.019,\ 0.111]$.

Con un prior uniforme $\operatorname{Beta}(1, 1)$ y los mismos datos, la posterior sería $\operatorname{Beta}(4, 48)$, con media $0.077$ e intervalo $[0.022,\ 0.162]$. El prior informativo equivale a 40 piezas previas y estrecha el intervalo.

:::figura[Prior Beta(2, 38) y posterior Beta(5, 85) tras 3 defectuosas de 50]{componente="PosteriorExplorer"}
```yaml
modo: prior
modelo: beta-binomial
a: 2
b: 38
exitos: 3
ensayos: 50
```
:::

:::figura[Prior uniforme con los mismos datos: posterior Beta(4, 48), más ancha]{componente="PosteriorExplorer"}
```yaml
modo: prior
modelo: beta-binomial
a: 1
b: 1
exitos: 3
ensayos: 50
```
:::

## Propiedades

- **Peso relativo.** En el modelo beta-binomial la media posterior es un promedio ponderado: $\frac{a + b}{a + b + n}\cdot\frac{a}{a + b} + \frac{n}{a + b + n}\cdot\frac{x}{n}$. El peso del prior es $(a + b)/(a + b + n)$, que tiende a cero cuando $n$ crece.
- **Regla de Cromwell.** Si el prior vale cero en una región, la posterior también vale cero ahí para cualquier dato. Conviene asignar probabilidad positiva a todo valor que no sea lógicamente imposible.
- **Clases de priors.** Según su propósito se distinguen priors informativos, débilmente informativos, no informativos, conjugados, impropios y de referencia.
- **Prior sobre transformaciones.** Un prior uniforme sobre $p$ no es uniforme sobre $\log(p/(1-p))$: la forma del prior depende de la parametrización.

:::figura[Con 500 piezas y 30 defectuosas, priors distintos llevan a posteriores casi iguales]{componente="PosteriorExplorer"}
```yaml
modo: prior
modelo: beta-binomial
a: 2
b: 38
exitos: 30
ensayos: 500
comparar: true
```
:::

## Errores comunes

- **Elegir el prior después de ver los datos.** Si se ajusta el prior para que se parezca a los datos, los datos se cuentan dos veces y la posterior resulta demasiado segura. El prior se fija con información independiente de la muestra que se analiza.
- **Creer que un prior uniforme no contiene información.** Uniforme sobre $p$ significa, por ejemplo, que $P(p < 0.1) = 0.1$, lo cual es una afirmación concreta. Además, no es uniforme en otras escalas.
- **Asignar probabilidad cero a valores "improbables".** Un prior truncado en $[0, 0.1]$ nunca permitirá concluir que la tasa de defectos es 0.2, aunque las 50 piezas salgan defectuosas.

## Conexiones

El prior es uno de los tres ingredientes de la [[distribucion-posterior]], junto con la [[verosimilitud-en-el-enfoque-bayesiano|verosimilitud]] y la [[evidencia-o-verosimilitud-marginal|evidencia]]. La familia más usada para probabilidades es la [[distribucion-beta]]. Las estrategias para elegirlo se estudian en priors conjugados, priors no informativos, priors débilmente informativos y elicitación de priors, y su influencia en el resultado se mide con la sensibilidad al prior.

## Formulario

:::formula[Posterior proporcional a prior por verosimilitud]
$$
p(\theta \mid x) \propto p(x \mid \theta)\,p(\theta)
$$
- $p(\theta)$: distribución a priori del parámetro $\theta$.
- $p(x \mid \theta)$: verosimilitud de los datos $x$.
- $p(\theta \mid x)$: distribución posterior.
:::

:::formula[Momentos del prior beta]
$$
\mathbb{E}[p] = \frac{a}{a + b}, \qquad \operatorname{Var}(p) = \frac{ab}{(a + b)^2 (a + b + 1)}
$$
- $p$: probabilidad de éxito desconocida.
- $a, b > 0$: parámetros del prior $\operatorname{Beta}(a, b)$; $a + b$ mide su concentración.
:::

:::formula[Media posterior como promedio ponderado]
$$
\mathbb{E}[p \mid x] = \frac{a + b}{a + b + n}\cdot\frac{a}{a + b} + \frac{n}{a + b + n}\cdot\frac{x}{n}
$$
- $x$: número de éxitos observados en $n$ ensayos.
- $a/(a + b)$: media a priori; $x/n$: proporción observada.
- $(a + b)/(a + b + n)$: peso del prior.
:::
