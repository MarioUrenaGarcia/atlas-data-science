---
id: prueba-de-razon-de-verosimilitud
titulo: Prueba de razón de verosimilitud
titulo_en: Likelihood ratio test
alias:
  - prueba de razón de verosimilitudes
  - prueba RV
  - LRT
modulo: 6
submodulo: '6.4'
orden: 14
nivel: intermedio
prerrequisitos:
  - lema-de-neyman-pearson
  - maxima-verosimilitud
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - verosimilitud
  - pruebas asintóticas
resumen: >
  Compara la máxima verosimilitud bajo la hipótesis nula con la máxima sin restricciones. Si imponer la nula
  baja mucho la verosimilitud, los datos la contradicen; el doble de la caída se compara con una ji cuadrada.
formula: '\Lambda = \frac{\sup_{\theta \in \Theta_0} L(\theta)}{\sup_{\theta \in \Theta} L(\theta)},\qquad -2\log\Lambda = 2\big[\ell(\hat{\theta}) - \ell(\hat{\theta}_0)\big]'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: trinidad
    n: 20
    exitos: 6
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
  - clave: agresti
publicado: true
---

## Intuición

La verosimilitud mide qué tan bien explica cada valor del parámetro los datos. La **prueba de razón de verosimilitudes** pregunta cuánto se pierde de ajuste al obligar al parámetro a cumplir la hipótesis nula. Si el mejor valor permitido por la nula explica los datos casi tan bien como el mejor valor sin restricciones, no hay motivo para rechazarla; si los explica mucho peor, sí.

La pérdida se mide como el doble de la caída en la log-verosimilitud. Esa cantidad tiene, con muestras grandes, una distribución ji cuadrada que no depende del modelo concreto, lo que convierte a la prueba en una herramienta universal: sirve para proporciones, tasas, modelos de regresión y comparación de modelos anidados.

## Definición

:::definicion[Prueba de razón de verosimilitudes]
Para $H_0: \theta \in \Theta_0$ frente a $H_1: \theta \in \Theta \setminus \Theta_0$,
$$
\Lambda(\mathbf{x}) = \frac{\sup_{\theta \in \Theta_0} L(\theta;\, \mathbf{x})}{\sup_{\theta \in \Theta} L(\theta;\, \mathbf{x})} \in [0, 1],
$$
y se rechaza $H_0$ cuando $\Lambda$ es pequeño, es decir, cuando $-2\log\Lambda = 2[\ell(\hat{\theta}) - \ell(\hat{\theta}_0)]$ es grande.
:::

Por el teorema de Wilks, bajo $H_0$ y regularidad, $-2\log\Lambda$ es aproximadamente $\chi^2_r$, con $r$ el número de restricciones que impone la nula.

:::nota[Qué significa cada símbolo]
- $\Lambda$: razón de verosimilitudes; $L$: verosimilitud; $\ell$: log-verosimilitud.
- $\Theta_0$: valores bajo $H_0$; $\Theta$: todos los valores; $\setminus$: diferencia de conjuntos.
- $\hat{\theta}$: estimador sin restricciones; $\hat{\theta}_0$: estimador bajo $H_0$; $r$: restricciones.
:::

## Cómo usar la visualización

Log-verosimilitud relativa de una proporción con 6 éxitos en 20 ensayos. Para cada $p_0$ que recorre el eje, la barra vertical azul es la caída $\ell(\hat{p}) - \ell(p_0)$; el doble de ella es el estadístico de razón de verosimilitudes. Las lecturas comparan con Wald y score.

Experimentos sugeridos:

1. Cerca de $\hat{p} = 0.3$ las tres pruebas coinciden.
2. Al alejarse $p_0$, la razón de verosimilitudes crece y su valor p cae bajo 0.05 poco después de $p_0 = 0.5$ (en 0.5 todavía vale 0.07).
3. Subir $n$ a 100 con 30 éxitos: la curva se estrecha y las tres estadísticas se parecen aún más.

## Ejemplo

Seis personas de 20 prefieren una nueva marca; $H_0: p = 0.5$.

1. $\hat{p} = 0.3$; $\ell(0.3) = 6\log 0.3 + 14\log 0.7 = -12.217$.
2. $\ell(0.5) = 20\log 0.5 = -13.863$.
3. $-2\log\Lambda = 2(-12.217 + 13.863) = 3.29$.
4. Con $\chi^2_1$: $p = 0.070$; al 5 % no se rechaza.
5. Wald da 3.81 ($p = 0.051$) y score 3.20 ($p = 0.074$): con muestras pequeñas difieren.

:::figura[Cuarenta personas con 12 a favor: misma proporción, más datos y una caída de verosimilitud mayor en p = 0.5.]{componente="HypothesisTestViz"}
```yaml
modo: trinidad
n: 40
exitos: 12
```
:::

## Propiedades

- **Generalidad:** se aplica a cualquier modelo con verosimilitud y nulas compuestas.
- **Invariancia:** el estadístico no cambia al reparametrizar.
- **Modelos anidados:** compara un modelo con un submodelo, como en regresión.
- **Optimalidad:** con hipótesis simples se reduce a la prueba de Neyman-Pearson.

:::figura[Bajo la nula, el estadístico de razón de verosimilitudes sigue aproximadamente una ji cuadrada con un grado de libertad.]{componente="HypothesisTestViz"}
```yaml
modo: wilks
n: 20
lambda: 3
grupos: 1
```
:::

## Errores comunes

- **Comparar modelos no anidados con la ji cuadrada.** La aproximación de Wilks requiere que la nula sea un caso particular.
- **Contar mal los grados de libertad.** Son las restricciones que impone $H_0$, no el número total de parámetros.
- **Aplicarla en la frontera del espacio de parámetros** (por ejemplo, varianza igual a cero): la distribución límite cambia.

:::figura[Con pocos conteos por grupo la aproximación ji cuadrada es más tosca y la tasa de rechazo se aparta del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: wilks
n: 3
lambda: 0.5
grupos: 1
```
:::

## Conexiones

Generaliza el [[lema-de-neyman-pearson]] usando la [[maxima-verosimilitud]] y la [[log-verosimilitud]]. Su distribución la da el [[teorema-de-wilks]]; sus alternativas asintóticas son la [[prueba-de-wald]] y la [[prueba-score]]. Invertida produce los [[intervalos-basados-en-verosimilitud]].

## Formulario

:::formula[Razón de verosimilitudes]
$$
\Lambda = \frac{\sup_{\Theta_0} L(\theta)}{\sup_{\Theta} L(\theta)}
$$

- $\Lambda$: razón de verosimilitudes; $L(\theta)$: verosimilitud; $\sup$: supremo; $\Theta_0$: valores bajo $H_0$; $\Theta$: todos los valores posibles.
:::

:::formula[Estadístico]
$$
-2\log\Lambda = 2\big[\ell(\hat{\theta}) - \ell(\hat{\theta}_0)\big] \;\dot\sim\; \chi^2_r
$$

- $\Lambda$: razón de verosimilitudes; $\ell$: log-verosimilitud; $\hat{\theta}$, $\hat{\theta}_0$: estimadores sin y con la restricción de $H_0$; $\chi^2_r$: ji cuadrada con $r$ grados de libertad; $r$: número de restricciones.
:::

:::formula[Caso binomial]
$$
-2\log\Lambda = 2\Big[x\log\frac{\hat{p}}{p_0} + (n - x)\log\frac{1 - \hat{p}}{1 - p_0}\Big]
$$

- $\Lambda$: razón de verosimilitudes; $x$: éxitos; $n$: ensayos; $\hat{p} = x/n$; $p_0$: valor bajo $H_0$; $\log$: logaritmo natural.
:::
