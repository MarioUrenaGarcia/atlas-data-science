---
id: cambio-de-covariables
titulo: Cambio de covariables
titulo_en: Covariate shift
alias:
  - covariate shift
  - desplazamiento de covariables
  - cambio en la distribución de las entradas
modulo: 12
submodulo: '12.4'
orden: 10
nivel: intermedio
prerrequisitos:
  - cambio-en-la-distribucion-de-datos
  - funcion-de-densidad-de-probabilidad
etiquetas:
  - producción
  - ponderación por importancia
  - extrapolación
  - monitoreo
resumen: >
  Hay cambio de covariables cuando la distribución de las entradas cambia entre entrenamiento y producción, pero la
  relación entre entradas y respuesta se conserva. El riesgo es extrapolar fuera de la región entrenada.
formula: 'w(\mathbf{x}) = \frac{p_{\text{prod}}(\mathbf{x})}{p_{\text{ent}}(\mathbf{x})}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: cambio
    tipo: covariables
    intensidad: 2
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Una empresa eléctrica pronostica la demanda diaria a partir de la temperatura. Entrenó su modelo con días templados, y en ese rango una recta describe bien la relación: más calor, un poco más de consumo. Llega una ola de calor. La física no cambió: un día de 38 grados consume lo que siempre ha consumido un día de 38 grados. Lo que cambió es que ahora casi todos los días son así, y el modelo casi no vio días de ese tipo.

Ese es el **cambio de covariables**: se mueven las entradas, no la relación. Si el modelo hubiera capturado la relación completa, no pasaría nada. El problema aparece cuando el modelo es una aproximación que solo funciona donde se entrenó. La recta era buena para días templados, pero la demanda real crece como una curva con el calor, y en la nueva región la recta se queda corta.

Una corrección clásica es la **ponderación por importancia**: al reajustar, se da más peso a los días de entrenamiento que se parecen a los de producción. El modelo dedica su flexibilidad a la región donde se usará. El precio es que, si producción se aleja mucho, unos pocos días cargan con todo el peso y la estimación se vuelve inestable.

## Definición

:::definicion[Cambio de covariables]
Hay **cambio de covariables** si

$$
p_{\text{prod}}(\mathbf{x}) \ne p_{\text{ent}}(\mathbf{x}) \quad \text{y} \quad p_{\text{prod}}(y \mid \mathbf{x}) = p_{\text{ent}}(y \mid \mathbf{x}).
$$

El error esperado en producción se puede escribir con datos de entrenamiento mediante el **peso de importancia**

$$
w(\mathbf{x}) = \frac{p_{\text{prod}}(\mathbf{x})}{p_{\text{ent}}(\mathbf{x})}, \qquad \mathbb{E}_{\text{prod}}[\ell] = \mathbb{E}_{\text{ent}}\left[w(\mathbf{x})\,\ell\right],
$$

y el ajuste ponderado minimiza $\sum_i w(\mathbf{x}_i)\,\ell_i$. La calidad de la ponderación se resume en el **tamaño efectivo de muestra**

$$
n_{\text{ef}} = \frac{\left(\sum_i w_i\right)^2}{\sum_i w_i^2}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: entradas; $y$: respuesta.
- $p_{\text{ent}}(\mathbf{x})$, $p_{\text{prod}}(\mathbf{x})$: densidades de las entradas en entrenamiento y producción.
- $p(y \mid \mathbf{x})$: relación entre entradas y respuesta, la misma en ambos periodos.
- $w(\mathbf{x})$: peso de importancia; $w_i = w(\mathbf{x}_i)$ para la observación $i$.
- $\ell$, $\ell_i$: pérdida del modelo, en general y en la observación $i$.
- $\mathbb{E}_{\text{ent}}$, $\mathbb{E}_{\text{prod}}$: esperanza con la distribución de entrenamiento o de producción.
- $n_{\text{ef}}$: número de observaciones con peso igual que darían la misma precisión.
:::

## Cómo usar la visualización

Los días de entrenamiento y los de producción, que aparecen al reproducir, se distinguen por color. La curva punteada es la relación verdadera entre temperatura y demanda; la recta continua, el modelo. Al activar la ponderación, cada día de entrenamiento se dibuja con un tamaño que crece con su peso y la recta se reajusta. Las lecturas comparan el error (raíz del error cuadrático medio) en entrenamiento y producción con y sin ponderación, y el tamaño efectivo.

Experimentos sugeridos: con desplazamiento 0, comprobar que el error en producción es el mismo con y sin ponderación; subirlo a 2 y activar la ponderación; llevarlo a 3 y observar cuánto cae el tamaño efectivo.

## Ejemplo

La temperatura estandarizada sigue $\mathcal{N}(0, 1)$ en entrenamiento y $\mathcal{N}(2, 1)$ en producción.

1. Peso de importancia: $w(x) = \frac{e^{-(x - 2)^2/2}}{e^{-x^2/2}} = e^{2x - 2}$.
2. Un día con $x = 0$ pesa $e^{-2} = 0.14$; con $x = 1$, $e^0 = 1$; con $x = 2$, $e^2 = 7.39$; con $x = 3$, $e^4 = 54.6$.
3. Con 150 días de entrenamiento, el error de la recta sin ponderar es 1.66 en entrenamiento y 4.05 en producción.
4. Con ponderación, el error en producción baja a 2.33, pero el tamaño efectivo cae de 150 a 11.7 días: la recta depende de unos pocos días calurosos.

:::figura[Ponderación con desplazamiento 2: los días calurosos de entrenamiento crecen y la recta se inclina hacia la región de producción.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: covariables
intensidad: 2
corregir: true
```
:::

## Propiedades

- **Un modelo correcto no sufre.** Si el modelo representa bien $p(y \mid \mathbf{x})$ en todo el rango, el cambio de covariables no lo afecta; el daño viene de la mala especificación combinada con extrapolación.
- **Las entradas bastan para detectarlo.** No hacen falta respuestas de producción; la [[deteccion-de-deriva]] sobre $p(\mathbf{x})$ lo revela.
- **La ponderación cambia sesgo por varianza.** Reduce el sesgo en la región nueva y aumenta la varianza, tanto más cuanto menor sea $n_{\text{ef}}$.

:::figura[Desplazamiento 3: la ponderación baja el error en producción de 9.6 a 2.3, pero el tamaño efectivo cae a unos 2 días y la recta depende de casi nada.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: covariables
intensidad: 3
corregir: true
```
:::

## Errores comunes

- **Ponderar sin revisar el tamaño efectivo.** Pesos de 50 sobre pocos puntos producen modelos tan variables como el original es sesgado.
- **Esperar que la ponderación invente datos.** Si producción cae donde no hay ningún día de entrenamiento, ningún peso lo compensa: se necesitan datos de esa región.
- **Confundirlo con deriva de concepto.** Si la relación misma cambió, reponderar no sirve; hay que reentrenar con respuestas nuevas, como en la [[deriva-de-concepto]].

:::figura[Sin desplazamiento no hay nada que corregir: los días de producción caen sobre los de entrenamiento y el error en producción es el mismo con y sin ponderación.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: covariables
intensidad: 0
```
:::

## Conexiones

Es uno de los tres casos del [[cambio-en-la-distribucion-de-datos]], junto al [[cambio-de-etiquetas]] y la [[deriva-de-concepto]]. Los pesos son cocientes de [[funcion-de-densidad-de-probabilidad|densidades]], y el ajuste ponderado es una [[media-ponderada]] de pérdidas. El [[sesgo-de-muestreo-en-conjuntos-de-datos]] produce el mismo problema cuando la muestra se reunió en una región distinta de la población.

## Formulario

:::formula[Peso de importancia]
$$
w(\mathbf{x}) = \frac{p_{\text{prod}}(\mathbf{x})}{p_{\text{ent}}(\mathbf{x})}
$$

- $p_{\text{prod}}(\mathbf{x})$, $p_{\text{ent}}(\mathbf{x})$: densidades de las entradas en producción y entrenamiento.
:::

:::formula[Pérdida en producción con datos de entrenamiento]
$$
\mathbb{E}_{\text{prod}}[\ell] = \mathbb{E}_{\text{ent}}\left[w(\mathbf{x})\,\ell\right]
$$

- $\ell$: pérdida del modelo.
- $\mathbb{E}_{\text{prod}}$, $\mathbb{E}_{\text{ent}}$: esperanzas con cada distribución.
:::

:::formula[Peso entre dos normales con la misma varianza]
$$
w(x) = \exp\left(\frac{(\mu_1 - \mu_0)\,x}{\sigma^2} - \frac{\mu_1^2 - \mu_0^2}{2\sigma^2}\right)
$$

- $\mu_0$, $\mu_1$: medias en entrenamiento y producción; $\sigma$: desviación estándar común.
:::

:::formula[Tamaño efectivo de muestra]
$$
n_{\text{ef}} = \frac{\left(\sum_i w_i\right)^2}{\sum_i w_i^2}
$$

- $w_i$: peso de la observación $i$.
:::
