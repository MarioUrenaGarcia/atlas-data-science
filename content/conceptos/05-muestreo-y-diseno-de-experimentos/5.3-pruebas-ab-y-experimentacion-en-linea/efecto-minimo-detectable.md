---
id: efecto-minimo-detectable
titulo: Efecto mínimo detectable
titulo_en: Minimum detectable effect
alias:
  - EMD
  - MDE
  - efecto detectable
modulo: 5
submodulo: '5.3'
orden: 3
nivel: intermedio
prerrequisitos:
  - prueba-a-b
  - poder-estadistico-en-la-planeacion-de-experimentos
relaciones:
  - tipo: relacionado
    id: calculo-del-tamano-de-muestra
etiquetas:
  - poder estadístico
  - tamaño de muestra
  - planeación de experimentos
  - conversión
resumen: >
  El efecto más pequeño que un experimento de cierto tamaño detecta con el poder deseado. Resume en un
  número qué puede y qué no puede descubrir una prueba A/B antes de lanzarla.
formula: '\text{EMD} = (z_{1-\alpha/2} + z_{1-\beta})\,\sigma\sqrt{\frac{2}{n}}'
visualizacion:
  componente: PowerAnalysis
  parametros:
    modo: efecto-minimo
    n: 20000
    nMaximo: 1000000
    tasaBase: 0.05
    alfa: 0.05
    potencia: 0.8
    variable: Conversión a compra
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Antes de lanzar una prueba A/B, un equipo de producto sabe cuántos usuarios puede incluir: digamos 20000 por variante. Con ese tamaño, ¿qué mejoras podría notar? Si la conversión es de 5 % y el cambio la sube a 5.1 %, ninguna prueba de ese tamaño lo distinguirá del azar; si la sube a 6 %, casi siempre se notará. Entre ambos extremos hay un umbral.

El **efecto mínimo detectable** es ese umbral: el efecto más pequeño que el experimento detecta con la probabilidad deseada, normalmente 80 %. Es la misma cuenta del análisis de poder, al revés: en lugar de preguntar cuántos usuarios hacen falta para un efecto dado, pregunta qué efecto se puede detectar con los usuarios disponibles. Si el efecto que razonablemente se espera es más pequeño que el mínimo detectable, la prueba casi seguro dirá "no hay diferencia", y conviene no correrla así.

## Definición

:::definicion[Efecto mínimo detectable]
Para una comparación de dos grupos de $n$ unidades, con desviación estándar $\sigma$ de la métrica, nivel de significancia $\alpha$ (bilateral) y poder $1 - \beta$, el **efecto mínimo detectable** es
$$
\text{EMD} = (z_{1-\alpha/2} + z_{1-\beta})\,\sigma\sqrt{\frac{2}{n}}.
$$
Para una métrica de conversión con tasa base $p$, $\sigma = \sqrt{p(1-p)}$, y el efecto relativo detectable es $\text{EMD}/p$.
:::

La fórmula sale de pedir que la distribución de la diferencia estimada bajo el efecto $\delta$ deje una fracción $1 - \beta$ más allá del valor crítico $z_{1-\alpha/2}\,\sigma\sqrt{2/n}$; despejando $\delta$ se obtiene el EMD. Como el error estándar baja con $\sqrt{n}$, el EMD también: para detectar la mitad de efecto hacen falta cuatro veces más usuarios.

:::nota[Qué significa cada símbolo]
- $\text{EMD}$: efecto mínimo detectable, en las unidades de la métrica.
- $n$: unidades por grupo.
- $\sigma$: desviación estándar de la métrica por unidad.
- $p$: tasa base de conversión del control.
- $\alpha$: nivel de significancia; $1 - \beta$: poder.
- $z_{1-\alpha/2}$, $z_{1-\beta}$: cuantiles de la normal estándar; para $\alpha = 0.05$ y poder 80 %, $1.96$ y $0.84$.
:::

## Cómo usar la visualización

La curva da el efecto mínimo detectable para cada tamaño por grupo, en escala logarítmica; la zona sombreada, por encima de la curva, son los efectos que el experimento detectaría con el poder elegido. Al reproducir, el tamaño crece hasta 20000 por variante y el encabezado hace la cuenta.

Experimentos sugeridos:

- Observa que con 20000 usuarios por variante el efecto mínimo es de unos 0.6 puntos porcentuales, un 12 % relativo.
- Sube la tasa base a 0.2: el efecto absoluto detectable crece, pero el relativo baja mucho.
- Cambia el poder a 90 %: la curva sube y hacen falta más usuarios para el mismo efecto.

## Ejemplo

Conversión base de 5 %, $\alpha = 0.05$, poder 80 % y 20000 usuarios por variante:

1. $\sigma = \sqrt{0.05 \cdot 0.95} = 0.218$.
2. Error estándar de la diferencia: $0.218\sqrt{2/20000} = 0.00218$.
3. $\text{EMD} = (1.96 + 0.84) \cdot 0.00218 = 0.0061$, es decir, 0.61 puntos porcentuales.
4. En términos relativos: $0.0061/0.05 = 12.2$ %. Una mejora esperada de 5 % relativo no se detectaría con fiabilidad.
5. Para detectar 6 % relativo (la mitad, aproximadamente), harían falta unos 80000 usuarios por variante.

:::figura[Una métrica continua: el ingreso por usuario, con desviación estándar de 40 pesos. Con 5000 usuarios por variante, el efecto mínimo detectable es de unos 2.24 pesos.]{componente="PowerAnalysis"}
```yaml
modo: efecto-minimo
n: 5000
nMaximo: 200000
desviacion: 40
alfa: 0.05
potencia: 0.8
variable: Ingreso por usuario
unidad: pesos
```
:::

## Propiedades

- **Decrece como $1/\sqrt{n}$**: cuadruplicar los usuarios reduce el EMD a la mitad.
- **Crece con la variabilidad de la métrica:** métricas muy dispersas, como el ingreso, tienen EMD grandes; reducir la varianza (por ejemplo con CUPED) lo baja.
- **En conversiones, el EMD relativo es mayor cuanto menor es la tasa base:** eventos raros requieren muchísimos usuarios.
- **Depende de $\alpha$ y del poder elegidos**, que deben fijarse antes del experimento.

:::figura[Propiedad de las tasas bajas: con una conversión base de 1 % y 20000 usuarios por variante, el efecto mínimo detectable relativo es cercano a 28 %.]{componente="PowerAnalysis"}
```yaml
modo: efecto-minimo
n: 20000
nMaximo: 1000000
tasaBase: 0.01
alfa: 0.05
potencia: 0.8
variable: Conversión a suscripción anual
```
:::

## Errores comunes

- **Elegir el EMD según lo que se puede pagar y no según lo que importa.** Si el efecto relevante para el negocio es menor, el experimento no sirve aunque esté bien calculado.
- **Interpretar un resultado no significativo como "el efecto es menor que el EMD".** Solo indica que no se detectó; el intervalo de confianza dice qué efectos siguen siendo compatibles con los datos.
- **Confundir efecto absoluto con relativo** al planear: 1 punto porcentual sobre 5 % es 20 % relativo.

:::figura[Error de confundir efecto absoluto con relativo: con una conversión base de 5 % y 5000 usuarios por grupo, el efecto mínimo detectable es de 1.2 puntos porcentuales, que es casi 25 % relativo, no 1.2 %.]{componente="PowerAnalysis"}
```yaml
modo: efecto-minimo
n: 5000
nMaximo: 200000
tasaBase: 0.05
alfa: 0.05
potencia: 0.8
variable: Conversión a compra
```
:::

## Conexiones

El efecto mínimo detectable es el [[poder-estadistico-en-la-planeacion-de-experimentos|análisis de poder]] despejado para el efecto en una [[prueba-a-b]]. Es el análogo, para comparaciones, del margen de error en el [[calculo-del-tamano-de-muestra]] de encuestas. Junto con el tráfico disponible determina la duración de un experimento, y las técnicas de reducción de varianza lo disminuyen sin más usuarios.

## Formulario

:::formula[Efecto mínimo detectable]
$$
\text{EMD} = (z_{1-\alpha/2} + z_{1-\beta})\,\sigma\sqrt{\frac{2}{n}}
$$

- $\text{EMD}$: efecto mínimo detectable, en las unidades de la métrica.
- $n$: unidades por grupo; $\sigma$: desviación estándar de la métrica.
- $z_{1-\alpha/2}$, $z_{1-\beta}$: cuantiles de la normal estándar para el nivel de significancia $\alpha$ y el poder $1 - \beta$.
:::

:::formula[Desviación estándar de una conversión]
$$
\sigma = \sqrt{p(1-p)}
$$

- $\sigma$: desviación estándar de una variable de Bernoulli.
- $p$: tasa base de conversión.
:::

:::formula[Efecto relativo detectable]
$$
\text{EMD}_{\text{relativo}} = \frac{\text{EMD}}{p}
$$

- $\text{EMD}_{\text{relativo}}$: efecto mínimo como fracción de la tasa base.
- $\text{EMD}$: efecto mínimo absoluto; $p$: tasa base.
:::

:::formula[Tamaño necesario para un efecto dado]
$$
n = \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2}{\delta^2}
$$

- $n$: unidades por grupo.
- $z_{1-\alpha/2}$, $z_{1-\beta}$: cuantiles de la normal estándar para el nivel de significancia $\alpha$ y el poder $1 - \beta$.
- $\sigma$: desviación estándar de la métrica; $\delta$: efecto que se quiere detectar.
:::
