---
id: priors-de-referencia
titulo: Priors de referencia
titulo_en: Reference priors
alias:
  - prior de referencia de Bernardo
  - priors de máxima información esperada
modulo: 7
submodulo: '7.1'
orden: 17
nivel: avanzado
prerrequisitos:
  - prior-de-jeffreys
  - divergencia-de-kullback-leibler
relaciones:
  - tipo: generaliza
    id: prior-de-jeffreys
etiquetas:
  - elección del prior
  - priors objetivos
  - información mutua
  - parámetros de ruido
resumen: >
  Priors que maximizan la información que los datos aportan sobre el parámetro de interés. En una
  dimensión coinciden con Jeffreys; con parámetros de ruido evitan los defectos del Jeffreys conjunto.
formula: '\pi^* = \arg\max_{\pi} \lim_{k \to \infty} \mathbb{E}_{x^{(k)}}\!\left[\operatorname{KL}\big(p(\theta \mid x^{(k)}) \,\|\, \pi(\theta)\big)\right]'
visualizacion:
  componente: PriorLab
  parametros:
    modo: referencia
    datos: [312, 287, 341, 298, 325, 305, 330, 293]
    unidad: ms
    contexto: Tiempos de reacción de una persona ante un estímulo visual; interesa su variabilidad σ.
referencias:
  - clave: wasserman
  - clave: gelman-bda
    capitulo: '2.8'
  - clave: murphy
publicado: true
---

## Intuición

Un laboratorio de psicología mide tiempos de reacción y le interesa la variabilidad $\sigma$ de una persona, no su media. La media también es desconocida, pero es un parámetro de ruido: hay que tenerlo en el modelo aunque no sea el objetivo.

La idea de Bernardo es escoger el prior que deje "más espacio" para que los datos enseñen: el que hace máxima, en promedio, la distancia entre el prior y la posterior. Un prior así aporta lo mínimo en el sentido de que los datos tienen el mayor efecto posible. Además, el procedimiento ordena los parámetros: primero se integra el de ruido y luego se optimiza para el de interés.

En una dimensión el resultado es el prior de Jeffreys. Con media y varianza desconocidas, el Jeffreys conjunto $1/\sigma^2$ actúa como si hubiera un dato extra y estrecha de más el intervalo de $\sigma$; el prior de referencia $1/\sigma$ reproduce exactamente el intervalo clásico basado en la chi cuadrada.

## Definición

:::definicion[Prior de referencia]
Para un parámetro de interés $\theta$, el prior de referencia $\pi^*$ es el límite, cuando el número $k$ de repeticiones independientes del experimento tiende a infinito, de los priors que maximizan la información esperada
$$
\mathbb{E}_{x^{(k)}}\!\left[\operatorname{KL}\big(p(\theta \mid x^{(k)}) \,\|\, \pi(\theta)\big)\right],
$$
la divergencia de Kullback-Leibler esperada entre la posterior y el prior. Con parámetros de ruido $\lambda$, se construye primero $\pi(\lambda \mid \theta)$ y luego $\pi(\theta)$ sobre el modelo integrado.
:::

donde $\pi(\theta)$ es un prior candidato; $x^{(k)}$ son los datos de $k$ repeticiones del experimento; $p(\theta \mid x^{(k)})$ es la posterior; $\operatorname{KL}$ es la divergencia de Kullback-Leibler; $\lambda$ son los parámetros de ruido.

Para una normal con $\mu$ y $\sigma$ desconocidas el prior de referencia es $\pi(\mu, \sigma) \propto 1/\sigma$. Con $n$ datos y $S = \sum_i (x_i - \bar{x})^2$:
$$
\frac{S}{\sigma^2} \,\Big|\, x \sim \chi^2_{n-1} \quad (\text{prior } 1/\sigma), \qquad \frac{S}{\sigma^2} \,\Big|\, x \sim \chi^2_{n} \quad (\text{prior } 1/\sigma^2),
$$
donde $\chi^2_\nu$ es la distribución chi cuadrada con $\nu$ grados de libertad.

## Cómo usar la visualización

Se dibuja la densidad posterior de $\sigma$ con el prior de referencia $1/\sigma$ (naranja, continua) y con el Jeffreys conjunto $1/\sigma^2$ (discontinua). La franja es el intervalo clásico al 95 % para $\sigma$. Los datos se agregan uno a uno desde tres.

Experimentos sugeridos:

1. Con 3 datos, compara los extremos superiores de los dos intervalos en las lecturas: el de Jeffreys conjunto es mucho menor.
2. Comprueba en cada paso que el intervalo de referencia y el clásico son idénticos.
3. Llega a 8 datos y observa que las dos curvas se acercan.

## Ejemplo

Ocho tiempos de reacción (ms): $312, 287, 341, 298, 325, 305, 330, 293$, con $\bar{x} = 311.4$, $S = 2561.9$ y $s = 19.13$ ms.

1. Prior de referencia $1/\sigma$: $S/\sigma^2 \sim \chi^2_7$. Con $\chi^2_{7;\,0.025} = 1.690$ y $\chi^2_{7;\,0.975} = 16.013$, el intervalo creíble al 95 % es
$$
\left[\sqrt{2561.9/16.013},\ \sqrt{2561.9/1.690}\right] = [12.65,\ 38.94]\ \text{ms},
$$
igual al intervalo de confianza clásico.
2. Prior de Jeffreys conjunto $1/\sigma^2$: $S/\sigma^2 \sim \chi^2_8$, y el intervalo es $[12.09,\ 34.28]$ ms, más estrecho de lo que justifican los datos.

:::figura[Ocho tiempos de reacción: intervalo de referencia [12.65, 38.94] ms]{componente="PriorLab"}
```yaml
modo: referencia
datos: [312, 287, 341, 298, 325, 305, 330, 293]
unidad: ms
```
:::

## Propiedades

- **Una dimensión.** Con un solo parámetro y regularidad, el prior de referencia es el [[prior-de-jeffreys]].
- **Invarianza.** Es invariante ante reparametrizaciones del parámetro de interés.
- **Depende del parámetro de interés.** Si interesa $\mu/\sigma$ en lugar de $\sigma$, el prior de referencia cambia; no hay un único prior "objetivo" para un modelo.
- **Buena cobertura.** En muchos modelos los intervalos creíbles de referencia tienen cobertura frecuentista cercana a la nominal, como en el caso de $\sigma$, donde es exacta.
- **Suele ser impropio.** Hay que verificar que la posterior sea propia.

## Errores comunes

- **Tratarlo como libre de supuestos.** Depende del modelo de muestreo, del orden de los parámetros y de cuál se declara de interés.
- **Usar el Jeffreys conjunto por defecto en varias dimensiones.** En el modelo normal produce intervalos de $\sigma$ demasiado estrechos; con más parámetros de ruido el problema empeora.
- **Calcular factores de Bayes con él.** Al ser impropio, la evidencia queda definida salvo una constante arbitraria.

## Conexiones

Generaliza el [[prior-de-jeffreys]] usando la [[divergencia-de-kullback-leibler]] para medir información. Pertenece a la familia de [[priors-no-informativos]] y suele ser uno de los [[priors-impropios]]. Su resultado para $\sigma$ coincide con el [[modelo-normal-con-gamma-inversa]] en su límite no informativo.

## Formulario

:::formula[Criterio de referencia]
$$
\pi^* = \arg\max_\pi \lim_{k \to \infty} \mathbb{E}_{x^{(k)}}\!\left[\operatorname{KL}\big(p(\theta \mid x^{(k)}) \,\|\, \pi(\theta)\big)\right]
$$
- $\pi$: prior candidato; $\pi^*$: prior de referencia.
- $x^{(k)}$: datos de $k$ repeticiones del experimento.
- $\operatorname{KL}$: divergencia de Kullback-Leibler.
:::

:::formula[Posterior de la escala normal]
$$
\pi(\mu, \sigma) \propto \sigma^{-c} \;\Rightarrow\; \frac{S}{\sigma^2} \,\Big|\, x \sim \chi^2_{n + c - 2}
$$
- $c = 1$: prior de referencia; $c = 2$: Jeffreys conjunto.
- $S = \sum_i (x_i - \bar{x})^2$; $n$: número de datos.
:::

:::formula[Intervalo creíble para σ]
$$
\left[\sqrt{\frac{S}{\chi^2_{\nu;\,1-\alpha/2}}},\ \sqrt{\frac{S}{\chi^2_{\nu;\,\alpha/2}}}\right]
$$
- $\chi^2_{\nu;\,q}$: cuantil $q$ de una chi cuadrada con $\nu$ grados de libertad.
- $\alpha$: uno menos el nivel; con $\nu = n - 1$ coincide con el intervalo clásico.
:::
